import PDFDocument from "pdfkit"; import path from "path";
import type { PDoc } from "@/lib/paper";
let fontkit: any;

const F = (pkg: string, file: string) => path.join(process.cwd(), "node_modules/@fontsource", pkg, "files", file);
const FONTS = [
  { n: "L", r: F("noto-sans", "noto-sans-latin-400-normal.woff"), b: F("noto-sans", "noto-sans-latin-700-normal.woff") },
  { n: "LX", r: F("noto-sans", "noto-sans-latin-ext-400-normal.woff"), b: F("noto-sans", "noto-sans-latin-ext-700-normal.woff") },
  { n: "D", r: F("noto-sans-devanagari", "noto-sans-devanagari-devanagari-400-normal.woff"), b: F("noto-sans-devanagari", "noto-sans-devanagari-devanagari-700-normal.woff") },
  { n: "DJ", r: F("dejavu-sans", "dejavu-sans-latin-400-normal.woff"), b: F("dejavu-sans", "dejavu-sans-latin-700-normal.woff") },
  { n: "M", r: F("noto-sans-math", "noto-sans-math-latin-400-normal.woff") }, { n: "S2M", r: F("noto-sans-symbols-2", "noto-sans-symbols-2-math-400-normal.woff") },
  { n: "S2", r: F("noto-sans-symbols-2", "noto-sans-symbols-2-symbols-400-normal.woff") }, { n: "S", r: F("noto-sans-symbols", "noto-sans-symbols-symbols-400-normal.woff") },
];
const cover: Record<string, any> = {};
const covers = (n: string, cp: number) => { cover[n] ??= fontkit.openSync(FONTS.find(f => f.n === n)!.r); return cover[n].hasGlyphForCodePoint(cp); };
function runs(text: string, bold: boolean) {
  const out: { font: string; text: string }[] = []; let cur = "L";
  for (const ch of text) {
    const cp = ch.codePointAt(0)!; let f = cur;
    if (!covers(cur, cp)) f = FONTS.find(x => covers(x.n, cp))?.n ?? "L";
    const name = bold && FONTS.find(x => x.n === f)?.b ? f + "-B" : f;
    if (out.length && out[out.length - 1].font === name) out[out.length - 1].text += ch; else out.push({ font: name, text: ch });
    cur = f;
  }
  return out;
}
type Doc = InstanceType<typeof PDFDocument>;
function put(doc: Doc, text: string, x: number, y: number, width: number, size: number, o: { bold?: boolean; align?: "left" | "right" | "center"; gray?: boolean } = {}) {
  doc.fontSize(size).fillColor(o.gray ? "#555555" : "#000000"); const rs = runs(text, !!o.bold);
  if (o.align === "center" || o.align === "right") {
    const widths = rs.map(r => doc.font(r.font).widthOfString(r.text)); const total = widths.reduce((a, b) => a + b, 0);
    let xx = o.align === "center" ? x + (width - total) / 2 : x + width - total; rs.forEach((r, i) => { doc.font(r.font).text(r.text, xx, y, { lineBreak: false }); xx += widths[i]; });
    doc.y = y + size * 1.25; return doc.y;
  }
  rs.forEach((r, i) => { doc.font(r.font); if (i === 0) doc.text(r.text, x, y, { width, continued: rs.length > 1 }); else doc.text(r.text, { continued: i < rs.length - 1 }); });
  return doc.y;
}
const hOf = (doc: Doc, text: string, width: number, size: number, bold = false) => { const r = runs(text, bold)[0]; return doc.fontSize(size).font(r?.font ?? "L").heightOfString(text, { width }) * 1.08; };

export async function renderPdf(d: PDoc, logo: Buffer | null): Promise<Buffer> {
  if (!fontkit) { const m: any = await import("fontkit"); fontkit = m.openSync ? m : m.default; }
  const M = d.compact ? 38 : 50; const doc = new PDFDocument({ size: "A4", margins: { top: M, bottom: M + 8, left: M, right: M }, bufferPages: true, info: { Title: `${d.header.school} – ${d.header.examLine}` } });
  for (const f of FONTS) { doc.registerFont(f.n, f.r); if (f.b) doc.registerFont(f.n + "-B", f.b); }
  const chunks: Buffer[] = []; doc.on("data", c => chunks.push(c)); const done = new Promise<Buffer>(res => doc.on("end", () => res(Buffer.concat(chunks))));
  const W = doc.page.width - 2 * M, base = d.compact ? 10 : 11, MW = 46, TW = W - MW, gap = d.compact ? 5 : 8;
  const ensure = (h: number) => { if (doc.y + h > doc.page.height - doc.page.margins.bottom) doc.addPage(); };

  // header
  let y = M; const hx = M;
  if (logo) { try { doc.image(logo, hx, y, { fit: [54, 54] }); } catch { /* unsupported image: skip logo */ } }
  put(doc, d.header.school, hx, y, W, 15, { bold: true, align: "center" }); y = doc.y;
  if (d.header.address) { put(doc, d.header.address, hx, y, W, 9, { align: "center" }); y = doc.y; }
  y = Math.max(y, M + (logo ? 58 : 0)) + 2;
  put(doc, d.header.examLine, hx, y, W, 12, { bold: true, align: "center" }); y = doc.y + 4;
  put(doc, d.header.stdLine, hx, y, W, 11, { bold: true, align: "center" }); y = doc.y + 4;
  if (d.header.set) put(doc, d.header.set, hx, M, W, 10, { bold: true, align: "right" });
  put(doc, d.header.time, hx, y, W / 2, base); put(doc, d.header.max, hx + W / 2, y, W / 2, base, { align: "right" }); y += base * 1.5;
  put(doc, d.header.date, hx, y, W / 2, base); put(doc, d.header.roll, hx + W / 2, y, W / 2, base, { align: "right" }); y += base * 1.5;
  doc.moveTo(M, y).lineTo(M + W, y).lineWidth(0.8).strokeColor("#000").stroke(); doc.y = y + 6;
  if (d.docTitle) { put(doc, d.docTitle + (d.header.set ? ` – ${d.header.set}` : ""), M, doc.y + 2, W, 13, { bold: true, align: "center" }); doc.y += 4; }
  if (d.kind === "paper" && d.instructions.length) {
    put(doc, d.ui.instr + ":", M, doc.y, W, base, { bold: true });
    d.instructions.forEach((t, i) => { ensure(hOf(doc, t, W - 16, base - 1)); put(doc, `${i + 1}.`, M, doc.y, 16, base - 1); const yy = doc.y; doc.y = yy - (base - 1) * 1.25; put(doc, t, M + 16, doc.y, W - 16, base - 1); });
    doc.y += 2; doc.moveTo(M, doc.y).lineTo(M + W, doc.y).lineWidth(0.4).strokeColor("#888").stroke(); doc.y += 8;
  }

  for (const s of d.sections) {
    ensure(70); const sy = doc.y;
    put(doc, `Q.${s.no}`, M, sy, 34, base + 0.5, { bold: true }); const afterNo = doc.y; doc.y = sy;
    put(doc, s.heading, M + 34, sy, TW - 34, base + 0.5, { bold: true }); const hy = doc.y;
    put(doc, `[${s.marksTotal}]`, M + W - MW, sy, MW, base + 0.5, { bold: true, align: "right" });
    doc.y = Math.max(hy, afterNo);
    if (s.note) { put(doc, s.note, M + 34, doc.y, TW - 34, base - 1, { gray: true }); }
    doc.y += 3;
    for (const it of s.items) {
      const textW = TW - 34;
      if (it.orBefore) { ensure(24); put(doc, d.ui.or, M, doc.y + 1, W, base, { bold: true, align: "center" }); doc.y += 3; }
      let need = hOf(doc, it.text, textW, base) + 6;
      if (d.kind === "scheme" && it.steps) need += it.steps.length * (base + 4);
      if (it.options) need += it.options.length * (base + 3);
      if (it.pairs) need += Math.max(it.pairs.a.length, it.pairs.b.length) * (base + 6);
      ensure(Math.min(need, 160));
      const iy = doc.y;
      put(doc, `${it.no}.`, M + 14, iy, 20, base); doc.y = iy;
      const qEnd = put(doc, it.text, M + 34, iy, textW, d.kind === "paper" ? base : base - 1, { gray: d.kind !== "paper" });
      if (it.showMarks && d.kind === "paper") put(doc, `(${it.marks})`, M + W - MW, iy, MW, base, { align: "right" });
      doc.y = qEnd + 2;
      if (it.options) {
        const short = it.options.every(o => o.length < 24) && it.options.length <= 4;
        if (short) { put(doc, it.options.map((o, i) => `${String.fromCharCode(97 + i)}) ${o}`).join("      "), M + 34, doc.y, textW, base); doc.y += 2; }
        else it.options.forEach((o, i) => { ensure(base + 4); put(doc, `${String.fromCharCode(97 + i)}) ${o}`, M + 40, doc.y, textW - 6, base); });
      }
      if (it.pairs) {
        const colW = (textW - 10) / 2; const n = Math.max(it.pairs.a.length, it.pairs.b.length);
        for (let i = 0; i < n; i++) {
          const a = it.pairs.a[i] ? `${i + 1}) ${it.pairs.a[i]}` : "", b = it.pairs.b[i] ? `${String.fromCharCode(97 + i)}) ${it.pairs.b[i]}` : "";
          const h = Math.max(hOf(doc, a || " ", colW, base), hOf(doc, b || " ", colW, base)); ensure(h + 2); const ry = doc.y;
          put(doc, a, M + 40, ry, colW - 6, base); put(doc, b, M + 40 + colW + 10, ry, colW - 6, base); doc.y = ry + h + 2;
        }
      }
      if (d.kind !== "paper") {
        const ay = doc.y; put(doc, d.kind === "key" ? it.answer ?? "" : `${d.ui.key === "ANSWER KEY" ? "Ans" : "✔"}: ${it.answer ?? ""}`, M + 34, ay, textW, base, { bold: true });
        if (it.altAnswers?.length) put(doc, `/ ${it.altAnswers.join(" / ")}`, M + 34, doc.y, textW, base - 1, { gray: true });
        if (d.kind === "scheme" && it.steps) {
          for (const st of it.steps) { const sh = hOf(doc, st.step, textW - 60, base - 1); ensure(sh + 2); const sy2 = doc.y; put(doc, `• ${st.step}`, M + 40, sy2, textW - 60, base - 1); put(doc, String(st.marks), M + W - MW, sy2, MW, base - 1, { align: "right" }); doc.y = Math.max(doc.y, sy2 + sh); }
          put(doc, `${d.ui.total}: ${it.marks}`, M + 40, doc.y + 1, textW, base - 1, { bold: true, align: "right" }); doc.y += 2;
        }
      }
      if (it.space) { const lines = Math.min(6, Math.max(2, Math.round(it.marks * 1.5))); for (let l = 0; l < lines; l++) { ensure(18); doc.y += 17; doc.moveTo(M + 34, doc.y).lineTo(M + W - MW, doc.y).lineWidth(0.3).strokeColor("#999").dash(1, { space: 2 }).stroke().undash(); } doc.y += 4; }
      doc.y += gap;
    }
    doc.y += 4;
  }
  // footer with page numbers
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(i); const pg = doc.page; const mb = pg.margins.bottom; pg.margins.bottom = 0;
    put(doc, `${d.ui.page} ${i + 1} / ${range.count}`, M, pg.height - 30, W, 9, { align: "center" });
    pg.margins.bottom = mb;
  }
  doc.end(); return done;
}
