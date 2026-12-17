export interface Page { page?: number; text: string }
export type FileKind = "pdf" | "docx" | "txt" | "image";
export const ALLOWED: Record<string, FileKind> = { "application/pdf": "pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx", "text/plain": "txt", "image/png": "image", "image/jpeg": "image" };

/** Validate the real file signature, not just the declared MIME type. */
export function sniff(buf: Buffer, mime: string): FileKind {
  const kind = ALLOWED[mime]; if (!kind) throw new Error("Unsupported file type. Upload PDF, DOCX, TXT, PNG or JPG.");
  const head = buf.subarray(0, 8);
  const ok = kind === "pdf" ? buf.subarray(0, 5).toString() === "%PDF-" : kind === "docx" ? head[0] === 0x50 && head[1] === 0x4b
    : kind === "image" ? (head[0] === 0x89 && head[1] === 0x50) || (head[0] === 0xff && head[1] === 0xd8) : !buf.subarray(0, 4096).includes(0);
  if (!ok) throw new Error("File content does not match its type.");
  return kind;
}
/**
 * Rebuilds page text from positioned PDF text items. Many PDFs store words as separate letters or fragments;
 * joining them all with spaces produced "C P r o g r a m m i n g". A space is added only where there is a visible gap,
 * and a line break where the baseline changes.
 */
export function joinTextItems(items: any[]): string {
  let out = "", lastY: number | null = null, lastEnd: number | null = null, lastSize = 10;
  for (const it of items) {
    if (typeof it?.str !== "string" || !it.str.length) continue;
    const t = it.transform ?? [1, 0, 0, 1, 0, 0]; const x = t[4], y = t[5];
    const size = Math.hypot(t[2], t[3]) || it.height || lastSize; const w = typeof it.width === "number" ? it.width : 0;
    if (lastY === null) out += it.str;
    else if (Math.abs(y - lastY) > Math.max(size, lastSize) * 0.5) out += "\n" + it.str;
    else {
      const gap = lastEnd === null || !w ? size : x - lastEnd;
      const needSpace = gap > Math.min(size, lastSize) * 0.17 && !/\s$/.test(out) && !/^\s/.test(it.str);
      out += (needSpace ? " " : "") + it.str;
    }
    lastY = y; lastEnd = w ? x + w : null; lastSize = size;
  }
  return despace(out.replace(/[ \t]+/g, " ").split("\n").map(l => l.trim()).filter(Boolean).join("\n"));
}

/** Share of words that are a single letter: ordinary prose is well under 15%; letter-spaced text is far above. */
export function letterSpacedRatio(text: string): number {
  const words = text.split(/\s+/).filter(w => /\p{L}/u.test(w)); if (words.length < 20) return 0;
  return words.filter(w => /^\p{L}$/u.test(w)).length / words.length;
}
/** Last resort for text that is still letter-spaced: glue runs of single letters back into words. */
export function despace(text: string): string {
  if (letterSpacedRatio(text) < 0.35) return text;
  return text.split("\n").map(line => line.replace(/(?:^|(?<=\s))((?:\p{L}{1,2} ){2,}\p{L}{1,2})(?=\s|$)/gu, m => m.replace(/ /g, ""))).join("\n");
}
export const looksGarbled = (text: string) => letterSpacedRatio(text) >= 0.35;

/** Text of every page with the current pdf.js (v3), which rebuilds damaged cross-reference tables ("bad XRef entry"). */
async function pdfPagesModern(buf: Buffer): Promise<Page[]> {
  const pdfjs: any = await import("pdfjs-dist/legacy/build/pdf.js");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), disableFontFace: true, isEvalSupported: false, useSystemFonts: false, stopAtErrors: false, verbosity: 0 }).promise;
  const pages: Page[] = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      // One unreadable page should not lose the whole document.
      try { const pg = await doc.getPage(i); const tc = await pg.getTextContent(); pages.push({ page: i, text: joinTextItems(tc.items) }); pg.cleanup(); }
      catch { pages.push({ page: i, text: "" }); }
    }
  } finally { await doc.destroy(); }
  return pages;
}
/** Older bundled pdf.js inside pdf-parse; only used if the modern reader fails. */
async function pdfPagesLegacy(buf: Buffer): Promise<Page[]> {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const pdf = require("pdf-parse/lib/pdf-parse.js"); const pages: Page[] = [];
  await pdf(buf, { pagerender: async (pd: any) => { const tc = await pd.getTextContent(); const t = joinTextItems(tc.items); pages.push({ page: pages.length + 1, text: t }); return t; } });
  return pages;
}
const DAMAGED = "This PDF could not be read because the file is damaged or saved in an unusual way. Open it and save it again as PDF (File → Print → Save as PDF / Microsoft Print to PDF), then upload the new file.";

export async function extractText(buf: Buffer, kind: FileKind, lang: string): Promise<{ pages: Page[]; pageCount?: number }> {
  if (kind === "pdf") {
    let pages: Page[] = []; let firstErr: unknown = null;
    try { pages = await pdfPagesModern(buf); } catch (e) { firstErr = e; }
    if (!pages.length) { try { pages = await pdfPagesLegacy(buf); } catch (e) { console.error("[pdf] could not read:", (firstErr as Error)?.message, "/", (e as Error).message); throw new Error(DAMAGED); } }
    const chars = pages.reduce((s, p) => s + p.text.length, 0);
    if (!pages.length || chars < 40 * pages.length) {
      // Scanned PDF: rasterize pages and OCR them (first 25 pages).
      // Little text can also mean a short document, so whatever text layer exists is kept if OCR finds nothing better.
      const textPages = pages.filter(p => p.text.trim().length > 0);
      let ocrPages: Page[] = []; let imgCount = 0;
      try { const { rasterizePdf } = await import("./rasterize"); const imgs = await rasterizePdf(buf, 25); imgCount = imgs.length; ocrPages = (await ocr(imgs, lang)).map((t, i) => ({ page: i + 1, text: t })).filter(p => p.text.trim().length > 20); }
      catch (e) { console.error("[pdf] OCR failed:", (e as Error).message); }
      const best = ocrPages.reduce((n, p) => n + p.text.length, 0) > chars ? ocrPages : textPages;
      if (!best.length) throw new Error(pages.length ? "No readable text found in this scanned PDF. Try a clearer scan or upload page images." : DAMAGED);
      return { pages: best, pageCount: pages.length || imgCount };
    }
    return { pages, pageCount: pages.length };
  }
  if (kind === "docx") { const mammoth = await import("mammoth"); const r = await mammoth.extractRawText({ buffer: buf }); return { pages: [{ text: r.value }] }; }
  if (kind === "txt") return { pages: [{ text: buf.toString("utf8") }] };
  const [text] = await ocr([buf], lang);
  return { pages: [{ page: 1, text }], pageCount: 1 };
}
/** OCR with Tesseract (language data is downloaded on first use). */
async function ocr(images: Buffer[], lang: string): Promise<string[]> {
  const { createWorker } = await import("tesseract.js");
  const w = await createWorker(lang === "marathi" ? "eng+mar" : lang === "hindi" ? "eng+hin" : "eng");
  try { const out: string[] = []; for (const img of images) out.push((await w.recognize(img)).data.text); return out; } finally { await w.terminate(); }
}
export function chunkPages(pages: Page[], size = 1100, overlap = 150) {
  const out: { i: number; page?: number; text: string }[] = []; let i = 0;
  for (const p of pages) {
    // Keep line breaks: headings and table-of-contents lines are how chapters are recognised later.
    const t = p.text.replace(/[ \t\f\v\r]+/g, " ").replace(/ ?\n[\s]*/g, "\n").trim(); let pos = 0;
    while (pos < t.length) {
      let end = Math.min(t.length, pos + size);
      if (end < t.length) { const sp = t.lastIndexOf(" ", end); if (sp > pos + size * 0.6) end = sp; }
      const piece = t.slice(pos, end).trim(); if (piece.length > 30) out.push({ i: i++, page: p.page, text: piece });
      if (end >= t.length) break; pos = Math.max(end - overlap, pos + 1);
    }
  }
  return out;
}
