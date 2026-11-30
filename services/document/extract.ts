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
export async function extractText(buf: Buffer, kind: FileKind, lang: string): Promise<{ pages: Page[]; pageCount?: number }> {
  if (kind === "pdf") {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const pdf = require("pdf-parse/lib/pdf-parse.js"); const pages: Page[] = [];
    await pdf(buf, { pagerender: async (pd: any) => { const tc = await pd.getTextContent(); const t = tc.items.map((i: any) => i.str).join(" ").replace(/\s+/g, " ").trim(); pages.push({ page: pages.length + 1, text: t }); return t; } });
    const chars = pages.reduce((s, p) => s + p.text.length, 0);
    if (!pages.length || chars < 40 * pages.length) {
      // Scanned PDF: rasterize pages and OCR them (first 25 pages).
      const { rasterizePdf } = await import("./rasterize"); const imgs = await rasterizePdf(buf, 25);
      const texts = await ocr(imgs, lang); const ocrPages = texts.map((t, i) => ({ page: i + 1, text: t })).filter(p => p.text.trim().length > 20);
      if (!ocrPages.length) throw new Error("No readable text found in this scanned PDF. Try a clearer scan or upload page images.");
      return { pages: ocrPages, pageCount: pages.length || imgs.length };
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
    const t = p.text.replace(/\s+/g, " ").trim(); let pos = 0;
    while (pos < t.length) {
      let end = Math.min(t.length, pos + size);
      if (end < t.length) { const sp = t.lastIndexOf(" ", end); if (sp > pos + size * 0.6) end = sp; }
      const piece = t.slice(pos, end).trim(); if (piece.length > 30) out.push({ i: i++, page: p.page, text: piece });
      if (end >= t.length) break; pos = Math.max(end - overlap, pos + 1);
    }
  }
  return out;
}
