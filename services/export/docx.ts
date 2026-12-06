import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, TabStopType, ImageRun, Footer, PageNumber, BorderStyle, VerticalAlign } from "docx";
import type { PDoc } from "@/lib/paper"; import { fitBox, type Logo } from "./logo";
const RIGHT = 9638; const FONT = "Nirmala UI";
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }; const noBorders = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
const t = (text: string, o: { bold?: boolean; size?: number; color?: string } = {}) => new TextRun({ text, bold: o.bold, size: o.size, color: o.color, font: FONT });
const p = (children: TextRun[], o: { align?: (typeof AlignmentType)[keyof typeof AlignmentType]; left?: number; after?: number; before?: number; tabRight?: boolean; keepNext?: boolean } = {}) =>
  new Paragraph({ children, alignment: o.align, indent: o.left ? { left: o.left } : undefined, spacing: { after: o.after ?? 80, before: o.before ?? 0 }, tabStops: o.tabRight ? [{ type: TabStopType.RIGHT, position: RIGHT }] : undefined, keepNext: o.keepNext });

export async function renderDocx(d: PDoc, logo: Logo | null): Promise<Buffer> {
  const body: (Paragraph | Table)[] = []; const sz = d.compact ? 20 : 22; const C = AlignmentType.CENTER;
  // header: borderless 3-column table (logo | centred school details | set label) so the logo never pushes the text off-centre
  const SIDE = 1500, MID = 9638 - 2 * SIDE; const cellB = { top: none, bottom: none, left: none, right: none };
  let logoRun: ImageRun | null = null; if (logo) { try { logoRun = new ImageRun({ type: "png", data: logo.data, transformation: fitBox(logo, 80, 80) }); } catch { /* skip logo */ } }
  const mid = [p([t(d.header.school, { bold: true, size: d.header.school.length > 45 ? 26 : 32 })], { align: C, after: 20 }), ...(d.header.address ? [p([t(d.header.address, { size: 18 })], { align: C, after: 10 })] : []), ...(d.header.contact ? [p([t(d.header.contact, { size: 16, color: "555555" })], { align: C, after: 0 })] : [])];
  body.push(new Table({ width: { size: 9638, type: WidthType.DXA }, columnWidths: [SIDE, MID, SIDE], borders: noBorders, rows: [new TableRow({ children: [
    new TableCell({ width: { size: SIDE, type: WidthType.DXA }, borders: cellB, verticalAlign: VerticalAlign.CENTER, children: [new Paragraph({ children: logoRun ? [logoRun] : [] })] }),
    new TableCell({ width: { size: MID, type: WidthType.DXA }, borders: cellB, verticalAlign: VerticalAlign.CENTER, children: mid }),
    new TableCell({ width: { size: SIDE, type: WidthType.DXA }, borders: cellB, children: [p(d.header.set ? [t(d.header.set, { bold: true, size: sz })] : [], { align: AlignmentType.RIGHT, after: 0 })] }),
  ] })] }));
  body.push(new Paragraph({ border: { bottom: { style: BorderStyle.DOUBLE, size: 6, color: "000000", space: 1 } }, spacing: { after: 100 } }));
  body.push(p([t(d.header.examLine, { bold: true, size: 24 })], { align: C, after: 20 }), p([t(d.header.stdLine, { bold: true, size: 22 })], { align: C, after: 100 }));
  body.push(p([t(d.header.time, { size: sz, bold: true }), t("\t"), t(d.header.max, { size: sz, bold: true })], { tabRight: true, after: 40 }), p([t(d.header.date, { size: sz }), t("\t"), t(d.header.roll, { size: sz })], { tabRight: true, after: 80 }));
  body.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: "000000", space: 1 } }, spacing: { after: 100 } }));
  if (d.docTitle) body.push(p([t(d.docTitle, { bold: true, size: 26 })], { align: C, after: 120 }));
  if (d.kind === "paper" && d.instructions.length) { body.push(p([t(d.ui.instr + ":", { bold: true, size: sz })], { after: 40 })); d.instructions.forEach((s, i) => body.push(p([t(`${i + 1}. ${s}`, { size: sz - 2 })], { left: 280, after: 30 }))); body.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "888888", space: 1 } }, spacing: { after: 120 } })); }

  for (const s of d.sections) {
    body.push(p([t(`Q.${s.no}  ${s.heading}`, { bold: true, size: sz + 1 }), t("\t"), t(`[${s.marksTotal}]`, { bold: true, size: sz + 1 })], { tabRight: true, before: 160, after: s.note ? 20 : 80, keepNext: true }));
    if (s.note) body.push(p([t(s.note, { size: sz - 2, color: "555555" })], { left: 480, after: 80, keepNext: true }));
    for (const it of s.items) {
      if (it.orBefore) body.push(p([t(d.ui.or, { bold: true, size: sz })], { align: C, after: 60 }));
      body.push(p([t(`${it.no}.  `, { size: sz }), t(it.text, { size: d.kind === "paper" ? sz : sz - 2, color: d.kind === "paper" ? undefined : "555555" }), ...(it.showMarks && d.kind === "paper" ? [t("\t"), t(`(${it.marks})`, { size: sz })] : [])], { tabRight: true, left: 0, after: 50, keepNext: !!(it.options || it.pairs) }));
      if (it.options) { const short = it.options.every(o => o.length < 24); if (short) body.push(p([t(it.options.map((o, i) => `${String.fromCharCode(97 + i)}) ${o}`).join("        "), { size: sz })], { left: 480, after: 60 })); else it.options.forEach((o, i) => body.push(p([t(`${String.fromCharCode(97 + i)}) ${o}`, { size: sz })], { left: 540, after: 20 }))); }
      if (it.pairs) {
        const n = Math.max(it.pairs.a.length, it.pairs.b.length); const cell = (txt: string) => new TableCell({ width: { size: 4500, type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none }, children: [p([t(txt, { size: sz })], { after: 20 })] });
        body.push(new Table({ width: { size: 9000, type: WidthType.DXA }, borders: noBorders, rows: Array.from({ length: n }, (_, i) => new TableRow({ children: [cell(it.pairs!.a[i] ? `${i + 1}) ${it.pairs!.a[i]}` : ""), cell(it.pairs!.b[i] ? `${String.fromCharCode(97 + i)}) ${it.pairs!.b[i]}` : "")] })) }));
      }
      if (d.kind !== "paper") {
        body.push(p([t(it.answer ?? "", { bold: true, size: sz })], { left: 480, after: 30 }));
        if (it.altAnswers?.length) body.push(p([t(`/ ${it.altAnswers.join(" / ")}`, { size: sz - 2, color: "555555" })], { left: 480, after: 30 }));
        if (d.kind === "scheme" && it.steps) { it.steps.forEach(st => body.push(p([t(`• ${st.step}`, { size: sz - 2 }), t("\t"), t(String(st.marks), { size: sz - 2 })], { left: 480, tabRight: true, after: 20 }))); if (it.steps.length) body.push(p([t(`${d.ui.total}: ${it.marks}`, { bold: true, size: sz - 2 })], { align: AlignmentType.RIGHT, after: 80 })); }
      }
      if (it.space) { const lines = Math.min(6, Math.max(2, Math.round(it.marks * 1.5))); for (let l = 0; l < lines; l++) body.push(new Paragraph({ border: { bottom: { style: BorderStyle.DOTTED, size: 2, color: "999999", space: 1 } }, spacing: { before: 200, after: 0 }, indent: { left: 480 } })); }
      body.push(new Paragraph({ spacing: { after: 60 } }));
    }
  }
  const doc = new Document({
    creator: "PaperCraft AI", title: `${d.header.school} – ${d.header.examLine}`, styles: { default: { document: { run: { font: FONT, size: sz } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: d.compact ? 760 : 1000, bottom: 1000, left: d.compact ? 760 : 1134, right: d.compact ? 760 : 1134 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: C, children: [new TextRun({ text: `${d.ui.page} `, font: FONT, size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18 }), new TextRun({ text: " / ", font: FONT, size: 18 }), new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 18 })] })] }) },
      children: body }],
  });
  return Buffer.from(await Packer.toBuffer(doc));
}
