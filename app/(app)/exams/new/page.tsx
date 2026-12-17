"use client";
import Link from "next/link"; import { useRouter } from "next/navigation"; import { useEffect, useMemo, useState } from "react"; import { LayoutTemplate } from "lucide-react";
import { api } from "@/lib/client"; import type { SourceT, TemplateT } from "@/types"; import { Button, Card, Field, Input, PageHeader, Select, useToast } from "@/components/ui"; import { useShell } from "@/components/AppShell";
import SeasonField from "@/components/exam/SeasonField"; import ExamNameField from "@/components/exam/ExamNameField"; import QuotaNote from "@/components/QuotaNote";
const norm = (s?: string) => (s ?? "").trim().toLowerCase();
export default function NewExam() {
  const r = useRouter(); const toast = useToast(); const { schools, current } = useShell(); const [sources, setSources] = useState<SourceT[]>([]); const [templates, setTemplates] = useState<TemplateT[]>([]); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ school: "", template: "", name: "", season: "", standard: "", subject: "", date: "", academicYear: "", durationMin: 90, maxMarks: 40, passingMarks: 14, source: "" });
  useEffect(() => { api("/api/sources").then(d => { const list: SourceT[] = d.sources.filter((s: SourceT) => s.chapters?.length); setSources(list); const pre = new URLSearchParams(location.search).get("source"); const s = list.find(x => x._id === pre); if (s) pickSource(s); }); }, []); // eslint-disable-line
  useEffect(() => { if (f.school) api(`/api/templates?school=${f.school}`).then(d => setTemplates(d.templates)).catch(() => {}); }, [f.school]);
  useEffect(() => { const s = schools.find(x => x._id === (f.school || current)) ?? (schools.length === 1 ? schools[0] : undefined); if (s && !f.school) setF(p => ({ ...p, school: s._id, standard: p.standard || s.standard || "", subject: p.subject || s.subject || "", academicYear: p.academicYear || s.academicYear || "" })); }, [schools, current]); // eslint-disable-line
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));
  // Choosing a source also fills in its standard and subject when those are still empty.
  const pickSource = (s?: SourceT) => setF(p => ({ ...p, source: s?._id ?? "", standard: p.standard || s?.standard || "", subject: p.subject || s?.subject || "" }));
  const applyRules = (id: string) => { const t = templates.find(x => x._id === id); setF(p => !t ? { ...p, template: "" } : { ...p, template: id, standard: t.standard || p.standard, subject: t.subject || p.subject, season: t.season || p.season, durationMin: t.durationMin ?? p.durationMin, maxMarks: t.maxMarks ?? p.maxMarks, passingMarks: t.passingMarks ?? p.passingMarks }); };
  // Saved rules for the class being set up, so they can be picked with one click.
  const match = useMemo(() => !f.template && f.standard && f.subject ? templates.find(t => norm(t.standard) === norm(f.standard) && norm(t.subject) === norm(f.subject)) : undefined, [templates, f.template, f.standard, f.subject]);
  const submit = async () => { setBusy(true); try { const body: any = { ...f }; for (const k of ["source", "date", "template", "season"]) if (!body[k]) delete body[k]; const d = await api("/api/examinations", { body }); r.push(`/exams/${d.exam._id}`); } catch (e) { toast((e as Error).message, "error"); setBusy(false); } };
  const ok = f.school && f.name.trim().length >= 2 && f.standard && f.subject && f.passingMarks <= f.maxMarks;
  if (!schools.length) return <><PageHeader title="Create question paper" /><Card className="p-6 text-sm text-slate2">Create a <Link className="text-accent" href="/schools">school profile</Link> first.</Card></>;
  return (<><PageHeader title="Create question paper" sub="Start with the basics. You will set up chapters, marks and the blueprint in the workspace." />
    <div className="max-w-3xl space-y-3"><QuotaNote />
    <Card className="p-5"><div className="grid gap-4 sm:grid-cols-2">
      <Field label="School"><Select value={f.school} onChange={e => { set("school", e.target.value); set("template", ""); }}><option value="">Select…</option>{schools.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</Select></Field>
      <Field label="Saved rules (optional)" hint={templates.length ? "Reuse the blueprint, marks and instructions you saved for a class" : "Save rules from a paper's setup panel to reuse them here"}><Select value={f.template} onChange={e => applyRules(e.target.value)} disabled={!templates.length}><option value="">{templates.length ? "Start fresh" : "None saved yet"}</option>{templates.map(t => <option key={t._id} value={t._id}>{t.name}{t.standard ? ` · Std ${t.standard}` : ""}{t.subject ? ` · ${t.subject}` : ""}</option>)}</Select></Field>
      {match && <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#B4D6FA] bg-brand-tint px-3 py-2 text-sm text-brand sm:col-span-2"><span className="flex items-center gap-2"><LayoutTemplate className="h-4 w-4" />You have saved rules for Std {match.standard} {match.subject}: “{match.name}”.</span><Button size="sm" onClick={() => applyRules(match._id)}>Use them</Button></div>}
      <ExamNameField value={f.name} onChange={v => set("name", v)} />
      <SeasonField value={f.season} onChange={v => set("season", v)} />
      <Field label="Standard"><Input value={f.standard} onChange={e => set("standard", e.target.value)} placeholder="10" /></Field><Field label="Subject"><Input value={f.subject} onChange={e => set("subject", e.target.value)} placeholder="Science" /></Field>
      <Field label="Examination date"><Input type="date" value={f.date} onChange={e => set("date", e.target.value)} /></Field><Field label="Academic year"><Input value={f.academicYear} onChange={e => set("academicYear", e.target.value)} placeholder="2026–27" /></Field>
      <Field label="Duration (minutes)"><Input type="number" min={5} value={f.durationMin} onChange={e => set("durationMin", +e.target.value)} /></Field>
      <Field label="Maximum marks" hint="Common choices: 40 or 80"><Input type="number" min={1} value={f.maxMarks} onChange={e => set("maxMarks", +e.target.value)} /></Field>
      <Field label="Passing marks" error={f.passingMarks > f.maxMarks ? "Cannot exceed maximum marks" : undefined}><Input type="number" min={0} value={f.passingMarks} onChange={e => set("passingMarks", +e.target.value)} /></Field>
      <Field label="Academic source" hint={sources.length ? "Questions are generated from the chapters of this upload" : undefined}><Select value={f.source} onChange={e => pickSource(sources.find(s => s._id === e.target.value))}><option value="">{sources.length ? "Choose later" : "No uploads yet"}</option>{sources.map(s => <option key={s._id} value={s._id}>{s.title}{s.standard ? ` · Std ${s.standard}` : ""}{s.subject ? ` · ${s.subject}` : ""} ({s.chapters.length} chapters)</option>)}</Select>{!sources.length && <Link href="/sources" className="mt-1 inline-block text-xs font-semibold text-brand hover:underline">Upload a textbook or syllabus →</Link>}</Field>
    </div><div className="mt-5 flex justify-end"><Button variant="primary" disabled={!ok} loading={busy} onClick={submit}>Continue to workspace</Button></div></Card></div></>);
}
