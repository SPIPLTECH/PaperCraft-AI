"use client";
import { useEffect, useState } from "react"; import { Wand2 } from "lucide-react";
import { api, cx } from "@/lib/client"; import { LANGS } from "@/lib/constants"; import { autoWeightage } from "@/lib/blueprint"; import type { SourceT } from "@/types";
import { Badge, Button, Field, Input, Select, Textarea, useToast } from "@/components/ui"; import { useShell } from "@/components/AppShell"; import type { WS } from "./ctx";
export default function SetupPanel({ ws }: { ws: WS }) {
  const { exam: e, patch } = ws; const { schools } = useShell(); const toast = useToast(); const [sources, setSources] = useState<SourceT[]>([]); const [templates, setTemplates] = useState<any[]>([]);
  useEffect(() => { api(`/api/templates?school=${e.school}`).then(d => setTemplates(d.templates)).catch(() => {}); }, [e.school]); // eslint-disable-line
  const applyTemplate = (id: string) => { const t = templates.find(x => x._id === id); if (!t) return; patch({ layout: t.layout, answerSpace: t.answerSpace, ...(t.instructions.length ? { instructions: t.instructions } : {}), ...(t.rows.length ? { rows: t.rows.map((r: any, i: number) => ({ id: "r" + Math.random().toString(36).slice(2, 6) + i, type: r.type, label: r.label, count: r.count, attempt: r.attempt, marksEach: r.marksEach, orAlternatives: r.orAlternatives })) } : {}) }); toast(`Template “${t.name}” applied${t.rows.length ? "; blueprint rows replaced" : ""}.`, "info"); };
  useEffect(() => { api("/api/sources").then(d => setSources(d.sources.filter((s: SourceT) => s.chapters?.length))); }, []);
  const srcChapters = ws.source?.chapters ?? []; const sel = e.chapters.filter(c => c.selected); const sum = sel.reduce((s, c) => s + c.marks, 0);
  const changeSource = async (id: string) => {
    if (!id) return patch({ source: null, chapters: [] });
    try { const d = await api(`/api/sources/${id}`); const names: string[] = d.source.chapters.map((c: any) => c.name); patch({ source: id, chapters: autoWeightage(names, e.maxMarks).map(c => ({ ...c, selected: true, topics: [] })) }); await ws.flush(); await ws.reload(); if (ws.questions.length) toast("Source changed. Existing questions are kept; review chapter coverage.", "info"); } catch (x) { toast((x as Error).message, "error"); }
  };
  const setCh = (i: number, c: Partial<(typeof e.chapters)[number]>) => patch({ chapters: e.chapters.map((x, k) => (k === i ? { ...x, ...c } : x)) });
  const dist = () => { const names = sel.map(c => c.name); const d = autoWeightage(names, e.maxMarks); patch({ chapters: e.chapters.map(c => (c.selected ? { ...c, marks: d.find(x => x.name === c.name)!.marks } : { ...c, marks: 0 })) }); };
  const setScope = (scope: "all" | "chapters" | "topics") => patch({ scope, chapters: scope === "all" ? e.chapters.map(c => ({ ...c, selected: true, topics: [] })) : scope === "chapters" ? e.chapters.map(c => ({ ...c, topics: [] })) : e.chapters });
  return (
    <div className="space-y-5">
      <section className="space-y-3"><h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Examination</h3>
        {templates.length > 0 && <Field label="Paper template"><Select value="" onChange={x => applyTemplate(x.target.value)}><option value="">Apply a template…</option>{templates.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}</Select></Field>}
        <Field label="Examination name"><Input value={e.name} onChange={x => patch({ name: x.target.value })} /></Field>
        <Field label="School"><Select value={e.school} onChange={x => patch({ school: x.target.value })}>{schools.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</Select></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Standard"><Input value={e.standard} onChange={x => patch({ standard: x.target.value })} /></Field><Field label="Subject"><Input value={e.subject} onChange={x => patch({ subject: x.target.value })} /></Field>
          <Field label="Date"><Input type="date" value={e.date ?? ""} onChange={x => patch({ date: x.target.value })} /></Field><Field label="Academic year"><Input value={e.academicYear ?? ""} onChange={x => patch({ academicYear: x.target.value })} /></Field>
          <Field label="Duration (min)"><Input type="number" min={5} value={e.durationMin} onChange={x => patch({ durationMin: +x.target.value || 5 })} /></Field><Field label="Maximum marks"><Input type="number" min={1} value={e.maxMarks} onChange={x => patch({ maxMarks: +x.target.value || 1 })} /></Field>
          <Field label="Passing marks" error={e.passingMarks > e.maxMarks ? "Exceeds maximum" : undefined}><Input type="number" min={0} value={e.passingMarks} onChange={x => patch({ passingMarks: +x.target.value || 0 })} /></Field>
          <Field label="Examination mode"><Select value={e.examMode} onChange={x => patch({ examMode: x.target.value })}><option>Written</option><option>Oral</option><option>Practical</option></Select></Field>
          <Field label="Paper language"><Select value={e.paperLanguage} onChange={x => patch({ paperLanguage: x.target.value as any })}>{LANGS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}</Select></Field>
          <Field label="Answer key language"><Select value={e.keyLanguage} onChange={x => patch({ keyLanguage: x.target.value as any })}>{LANGS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}</Select></Field>
          <Field label="Paper sets"><Select value={e.sets.length} onChange={x => patch({ sets: ["A", "B", "C", "D"].slice(0, +x.target.value) })}>{[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}</Select></Field>
          <Field label="Layout"><Select value={e.layout} onChange={x => patch({ layout: x.target.value as any })}><option value="standard">Standard</option><option value="compact">Compact</option></Select></Field>
          {e.sets.length > 1 && <Field label="Set type" className="col-span-2"><Select value={e.setMode} onChange={x => patch({ setMode: x.target.value as any })}><option value="shuffle">Same questions, different order</option><option value="equivalent">Equivalent (different questions)</option></Select></Field>}</div>
        <label className="flex items-center gap-2 text-sm text-slate2"><input type="checkbox" checked={e.answerSpace} onChange={x => patch({ answerSpace: x.target.checked })} />Include answer space on the paper</label>
        <label className="flex items-center gap-2 text-sm text-slate2"><input type="checkbox" checked={e.printPassing} onChange={x => patch({ printPassing: x.target.checked })} />Show passing marks on paper</label>
        <Field label="General instructions (one per line)" hint="Leave empty to use the school default."><Textarea value={e.instructions.join("\n")} onChange={x => patch({ instructions: x.target.value.split("\n") })} /></Field>
        {e.sets.length > 1 && <p className="text-[11px] text-muted">{e.setMode === "equivalent" ? "Each extra set gets different questions with the same sections, marks, chapters and difficulty. Generate them from the Questions tab." : "Sets contain the same questions in a different order, with a separate answer key per set."}</p>}
      </section>
      <section className="space-y-3"><h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Syllabus scope</h3>
        <Field label="Academic source" hint="Questions are generated from this source's approved chapters."><Select value={e.source ?? ""} onChange={x => changeSource(x.target.value)}><option value="">Select a source…</option>{sources.map(s => <option key={s._id} value={s._id}>{s.title}{s.approved ? "" : " (not approved)"}</option>)}</Select></Field>
        {ws.source && !ws.source.approved && <p className="text-xs text-warn">This source&apos;s chapters have not been approved yet. Review and approve them under Academic Sources.</p>}
        {e.chapters.length > 0 && <>
          <div className="flex gap-1 rounded-md bg-canvas p-1 text-xs">{([["all", "Entire syllabus"], ["chapters", "Selected chapters"], ["topics", "Selected topics"]] as const).map(([v, l]) => <button key={v} onClick={() => setScope(v)} className={cx("flex-1 rounded px-2 py-1.5", e.scope === v ? "bg-white font-medium text-navy shadow-card" : "text-slate2")}>{l}</button>)}</div>
          <div className="flex items-center justify-between"><span className="text-xs font-medium text-slate2">Chapter weightage</span><div className="flex items-center gap-2"><Badge tone={sum === e.maxMarks ? "ok" : "danger"}>{sum} / {e.maxMarks} marks</Badge><Button size="sm" onClick={dist}><Wand2 className="h-3 w-3" />Distribute equally</Button></div></div>
          <ul className="space-y-1.5">{e.chapters.map((c, i) => { const topics = srcChapters.find(s => s.name === c.name)?.topics ?? []; return (
            <li key={c.name} className={cx("rounded-md border p-2", c.selected ? "border-line bg-white" : "border-line bg-canvas")}>
              <div className="flex items-center gap-2"><input type="checkbox" aria-label={`Include ${c.name}`} disabled={e.scope === "all"} checked={c.selected} onChange={x => setCh(i, { selected: x.target.checked })} /><span className="min-w-0 flex-1 truncate text-sm text-ink" title={c.name}>{c.name}</span>
                <input type="number" min={0} aria-label={`Marks for ${c.name}`} disabled={!c.selected} value={c.marks} onChange={x => setCh(i, { marks: Math.max(0, +x.target.value || 0) })} className="h-8 w-14 rounded border border-line px-1.5 text-right text-sm disabled:bg-canvas" /></div>
              <div className="mt-1.5 h-1 rounded bg-line"><div className="h-1 rounded bg-accent" style={{ width: `${Math.min(100, (c.marks / Math.max(e.maxMarks, 1)) * 100)}%` }} /></div>
              {e.mode === "advanced" && c.selected && (srcChapters.find(s => s.name === c.name)?.learningOutcomes?.length ?? 0) > 0 && <div className="mt-2 space-y-1 border-t border-line pt-2"><div className="text-[11px] font-medium text-muted">Learning outcomes to assess</div>{srcChapters.find(s => s.name === c.name)!.learningOutcomes!.map(o => <label key={o} className="flex items-start gap-2 text-xs text-slate2"><input type="checkbox" className="mt-0.5" checked={(c.outcomes ?? []).includes(o)} onChange={x => setCh(i, { outcomes: x.target.checked ? [...(c.outcomes ?? []), o] : (c.outcomes ?? []).filter(n => n !== o) })} />{o}</label>)}</div>}
              {e.scope === "topics" && c.selected && topics.length > 0 && <div className="mt-2 space-y-1 border-t border-line pt-2">{topics.map(t => <label key={t.name} className="flex items-center gap-2 text-xs text-slate2"><input type="checkbox" checked={c.topics.length === 0 || c.topics.includes(t.name)} onChange={x => { const all = topics.map(z => z.name); const cur = c.topics.length ? c.topics : all; const next = x.target.checked ? [...new Set([...cur, t.name])] : cur.filter(n => n !== t.name); setCh(i, { topics: next.length === all.length ? [] : next }); }} />{t.name}</label>)}</div>}
            </li>); })}</ul></>}
      </section>
    </div>);
}
