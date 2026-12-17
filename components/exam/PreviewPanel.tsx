"use client";
import { useMemo, useState } from "react"; import { Download, FileText } from "lucide-react";
import { buildPaper, type DocKind, type PDoc } from "@/lib/paper"; import { cx } from "@/lib/client"; import { Button, Empty } from "@/components/ui"; import type { WS } from "./ctx";

function PaperView({ d }: { d: PDoc }) {
  const h = d.header;
  return (
    <div className={cx("paper mx-auto w-full max-w-[794px] bg-white text-black shadow-[0_1px_8px_rgba(23,43,77,.15)]", d.compact ? "p-6 text-[12px]" : "p-8 text-[13px]")} style={{ lineHeight: 1.45 }}>
      <div className={cx("grid items-center gap-2", h.logoUrl || h.set ? "grid-cols-[64px_minmax(0,1fr)_64px]" : "grid-cols-1")}>
        {(h.logoUrl || h.set) && <div className="flex h-16 w-16 items-center justify-center">{h.logoUrl && /* eslint-disable-next-line @next/next/no-img-element */ <img src={h.logoUrl} alt="School logo" className="max-h-16 max-w-16 object-contain" />}</div>}
        <div className="min-w-0 text-center"><div className="text-[17px] font-bold leading-tight">{h.school || "School name"}</div>{h.address && <div className="text-[11px]">{h.address}</div>}{h.contact && <div className="text-[10px] text-neutral-600">{h.contact}</div>}</div>
        {(h.logoUrl || h.set) && <div className="self-start text-right">{h.set && <span className="inline-block border border-black px-2 py-0.5 text-[12px] font-bold">{h.set}</span>}</div>}
      </div>
      <div className="mt-1.5 border-t-[3px] border-double border-black pt-1 text-center"><div className="font-bold">{h.examLine}</div><div className="font-bold">{h.stdLine}</div></div>
      <div className="mt-2 flex justify-between font-semibold"><span>{h.time}</span><span>{h.max}</span></div><div className="flex justify-between border-b border-black pb-1"><span>{h.date}</span><span>{h.roll}</span></div>
      {d.docTitle && <div className="my-2 text-center text-[15px] font-bold">{d.docTitle}{h.set ? ` – ${h.set}` : ""}</div>}
      {d.kind === "paper" && d.instructions.length > 0 && <div className="mb-2 mt-2 border-b border-neutral-400 pb-2"><div className="font-bold">{d.ui.instr}:</div><ol className="list-decimal pl-5 text-[12px]">{d.instructions.map((t, i) => <li key={i}>{t}</li>)}</ol></div>}
      {d.sections.map(s => <div key={s.no} className="mt-3"><div className="flex justify-between font-bold"><span>Q.{s.no}&nbsp;&nbsp;{s.heading}</span><span>[{s.marksTotal}]</span></div>{s.note && <div className="pl-8 text-[11px] text-neutral-600">{s.note}</div>}
        {s.items.map(it => <div key={it.id}>{it.orBefore && <div className="my-1 text-center font-bold">{d.ui.or}</div>}
          <div className="mt-1.5 flex gap-2 pl-3"><span className="w-5 shrink-0">{it.no}.</span><div className="min-w-0 flex-1"><div className={d.kind === "paper" ? "" : "text-[12px] text-neutral-600"}>{it.text}</div>
            {it.options && <div className={cx("mt-0.5", it.options.every(o => o.length < 24) ? "flex flex-wrap gap-x-6" : "space-y-0.5 pl-3")}>{it.options.map((o, i) => <div key={i}>{String.fromCharCode(97 + i)}) {o}</div>)}</div>}
            {it.pairs && <div className="mt-0.5 grid grid-cols-2 gap-x-6 pl-3">{Array.from({ length: Math.max(it.pairs.a.length, it.pairs.b.length) }).map((_, i) => <div key={i} className="contents"><div>{it.pairs!.a[i] ? `${i + 1}) ${it.pairs!.a[i]}` : ""}</div><div>{it.pairs!.b[i] ? `${String.fromCharCode(97 + i)}) ${it.pairs!.b[i]}` : ""}</div></div>)}</div>}
            {d.kind !== "paper" && <div className="mt-0.5 whitespace-pre-line font-bold">{it.answer}{it.altAnswers?.length ? <span className="font-normal text-neutral-600"> / {it.altAnswers.join(" / ")}</span> : null}</div>}
            {d.kind === "scheme" && it.steps && it.steps.length > 0 && <div className="mt-0.5 pl-3 text-[12px]">{it.steps.map((st, i) => <div key={i} className="flex justify-between"><span>• {st.step}</span><span>{st.marks}</span></div>)}<div className="text-right font-bold">{d.ui.total}: {it.marks}</div></div>}
            {d.kind === "scheme" && it.explanation && <div className="mt-0.5 pl-3 text-[11px] italic text-neutral-600">{it.explanation}</div>}
            {it.space && <div className="mt-1">{Array.from({ length: Math.min(6, Math.max(2, Math.round(it.marks * 1.5))) }).map((_, i) => <div key={i} className="h-5 border-b border-dotted border-neutral-400" />)}</div>}</div>
            {it.showMarks && <span className={cx("shrink-0", d.kind !== "paper" && "font-semibold")}>({it.marks})</span>}</div></div>)}</div>)}
    </div>);
}

export default function PreviewPanel({ ws, initialDoc }: { ws: WS; initialDoc: DocKind }) {
  const { exam: e } = ws; const [doc, setDoc] = useState<DocKind>(initialDoc); const [set, setSet] = useState(e.sets[0]); const cur = e.sets.includes(set) ? set : e.sets[0];
  const d = useMemo(() => buildPaper(e, ws.school, ws.questions, cur, doc), [e, ws.school, ws.questions, cur, doc]);
  const url = (format: string) => `/api/exports/${e._id}?doc=${doc}&format=${format}&set=${cur}`;
  const tabs: [DocKind, string][] = [["paper", "Question paper"], ["key", "Answer key"], ["scheme", "Marking scheme"]];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><div role="tablist" className="flex gap-1">{tabs.map(([v, l]) => <button key={v} role="tab" aria-selected={doc === v} onClick={() => setDoc(v)} className={cx("relative px-2.5 py-1.5 text-sm transition-colors", doc === v ? "font-semibold text-ink after:absolute after:inset-x-2.5 after:-bottom-0.5 after:h-[3px] after:rounded-full after:bg-brand" : "text-slate2 hover:text-ink")}>{l}</button>)}</div>
        <div className="flex items-center gap-2">{e.sets.length > 1 && <select aria-label="Paper set" value={cur} onChange={x => setSet(x.target.value)} className="h-8 rounded-md border border-line bg-white px-2 text-xs">{e.sets.map(s => <option key={s} value={s}>Set {s}</option>)}</select>}
          <a href={url("pdf")} aria-disabled={!ws.questions.length} className={cx(!ws.questions.length && "pointer-events-none opacity-50")}><Button size="sm" variant="primary"><Download className="h-3.5 w-3.5" />PDF</Button></a>
          <a href={url("docx")} aria-disabled={!ws.questions.length} className={cx(!ws.questions.length && "pointer-events-none opacity-50")}><Button size="sm"><Download className="h-3.5 w-3.5" />Word</Button></a></div></div>
      {!ws.questions.length ? <Empty icon={<FileText className="h-8 w-8" />} title="Nothing to preview yet" text="The live A4 preview appears here as soon as questions exist." /> : <><div className="overflow-x-auto rounded-lg bg-[#EDEBE9] p-4"><PaperView d={d} /></div><p className="text-[11px] text-muted">Preview approximates the exported layout; page breaks are decided at export. Edits you make autosave and appear here immediately.</p></>}
    </div>);
}
