"use client";
/**
 * Reads an uploaded book in the teacher's browser, so file size is never limited by the server.
 * PDF text comes from pdf.js; pages with almost no text (scans) and images are read with Tesseract OCR.
 * Pages are handed to `onPages` in small batches while reading continues.
 */
import { joinTextItems, type Page } from "./text";

export type Progress = { stage: "reading" | "ocr" | "saving"; done: number; total: number };
type Opts = { lang: string; onProgress: (p: Progress) => void; onPages: (pages: Page[]) => Promise<void> };

const BATCH_CHARS = 900_000; // stays well under the hosting request limit (4.5 MB)
const ocrLang = (l: string) => (l === "marathi" ? "eng+mar" : l === "hindi" ? "eng+hin" : "eng");

/** Collects pages and flushes them in batches. */
function batcher(onPages: Opts["onPages"]) {
  let buf: Page[] = [], chars = 0;
  return {
    async add(p: Page) { if (!p.text.trim()) return; buf.push(p); chars += p.text.length; if (chars >= BATCH_CHARS || buf.length >= 400) await this.flush(); },
    async flush() { if (!buf.length) return; const b = buf; buf = []; chars = 0; await onPages(b); },
  };
}

let ocrWorker: Promise<any> | null = null; let ocrFor = "";
async function ocr(img: HTMLCanvasElement | File, lang: string): Promise<string> {
  if (!ocrWorker || ocrFor !== lang) {
    if (ocrWorker) (await ocrWorker).terminate();
    const { createWorker } = await import("tesseract.js"); ocrFor = lang; ocrWorker = createWorker(ocrLang(lang));
  }
  const { data } = await (await ocrWorker).recognize(img); return data.text ?? "";
}
export async function stopOcr() { if (ocrWorker) { (await ocrWorker).terminate(); ocrWorker = null; } }

async function readPdf(file: File, o: Opts): Promise<number> {
  const pdfjs: any = await import("pdfjs-dist/build/pdf");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.js";
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), stopAtErrors: false, isEvalSupported: false }).promise;
  const b = batcher(o.onPages); const total = doc.numPages;
  try {
    for (let i = 1; i <= total; i++) {
      o.onProgress({ stage: "reading", done: i - 1, total });
      let text = "";
      try {
        const page = await doc.getPage(i); text = joinTextItems((await page.getTextContent()).items);
        if (text.replace(/\s/g, "").length < 40) {
          // Scanned page: render it and read it with OCR.
          o.onProgress({ stage: "ocr", done: i - 1, total });
          const vp = page.getViewport({ scale: 2 }); const c = document.createElement("canvas"); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
          await page.render({ canvasContext: c.getContext("2d")!, viewport: vp }).promise;
          const t = await ocr(c, o.lang); if (t.trim().length > text.trim().length) text = t;
          c.width = 0; c.height = 0;
        }
        page.cleanup();
      } catch { /* one unreadable page should not stop the whole book */ }
      await b.add({ page: i, text });
    }
    await b.flush(); o.onProgress({ stage: "reading", done: total, total });
  } finally { await doc.destroy(); await stopOcr(); }
  return total;
}

/** Returns the page count. Throws only when the file cannot be opened at all. */
export async function readInBrowser(file: File, o: Opts): Promise<number> {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) {
    try { return await readPdf(file, o); }
    catch (e) { throw new Error(`This PDF could not be opened (${(e as Error).message}). If it is password-protected, remove the password and try again.`); }
  }
  if (name.endsWith(".docx")) {
    const mammoth: any = await import("mammoth/mammoth.browser"); o.onProgress({ stage: "reading", done: 0, total: 1 });
    const r = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() }); await o.onPages([{ text: r.value }]); return 1;
  }
  if (name.endsWith(".txt") || file.type === "text/plain") { await o.onPages([{ text: await file.text() }]); return 1; }
  if (/\.(png|jpe?g)$/.test(name) || file.type.startsWith("image/")) {
    o.onProgress({ stage: "ocr", done: 0, total: 1 }); const t = await ocr(file, o.lang); await stopOcr(); await o.onPages([{ page: 1, text: t }]); return 1;
  }
  throw new Error("Unsupported file type. Upload PDF, DOCX, TXT, PNG or JPG.");
}
