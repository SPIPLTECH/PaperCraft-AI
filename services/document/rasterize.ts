/** Renders PDF pages to PNG buffers (for OCR of scanned PDFs). Limited to the first `max` pages. */
export async function rasterizePdf(buf: Buffer, max = 25, scale = 2): Promise<Buffer[]> {
  const { createCanvas } = await import("@napi-rs/canvas");
  const pdfjs: any = await import("pdfjs-dist/legacy/build/pdf.js");
  const factory = { create(w: number, h: number) { const canvas = createCanvas(w, h); return { canvas, context: canvas.getContext("2d") }; }, reset(c: any, w: number, h: number) { c.canvas.width = w; c.canvas.height = h; }, destroy(c: any) { c.canvas.width = 0; c.canvas.height = 0; } };
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), disableFontFace: true, useSystemFonts: false, canvasFactory: factory, isEvalSupported: false }).promise;
  const out: Buffer[] = [];
  for (let i = 1; i <= Math.min(doc.numPages, max); i++) {
    const page = await doc.getPage(i); const vp = page.getViewport({ scale }); const c = factory.create(Math.ceil(vp.width), Math.ceil(vp.height));
    await page.render({ canvasContext: c.context, viewport: vp, canvasFactory: factory }).promise; out.push(c.canvas.toBuffer("image/png")); page.cleanup();
  }
  await doc.destroy(); return out;
}
