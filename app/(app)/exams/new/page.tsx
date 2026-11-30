"use client";
import Link from "next/link"; import { useRouter } from "next/navigation"; import { useEffect, useState } from "react";
import { api } from "@/lib/client"; import type { SchoolT, SourceT } from "@/types"; import { Button, Card, Field, Input, PageHeader, Select, useToast } from "@/components/ui"; import { useShell } from "@/components/AppShell";
export default function NewExam() {
  const r = useRouter(); const toast = useToast(); const { schools, current } = useShell(); const [sources, setSources] = useState<SourceT[]>([]); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ school: "", name: "", standard: "", subject: "", date: "", academicYear: "", durationMin: 90, maxMarks: 40, passingMarks: 14, source: "" });
  useEffect(() => { api("/api/sources").then(d => setSources(d.sources.filter((s: SourceT) => s.chapters?.length))); }, []);
  useEffect(() => { const s = schools.find(x => x._id === (f.school || current)) ?? (schools.length === 1 ? schools[0] : undefined); if (s && !f.school) setF(p => ({ ...p, school: s._id, standard: p.standard || s.standard || "", subject: p.subject || s.subject || "", academicYear: p.academicYear || s.academicYear || "" })); }, [schools, current]); // eslint-disable-line
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }));
  const submit = async () => { setBusy(true); try { const body: any = { ...f }; if (!body.source) delete body.source; if (!body.date) delete body.date; const d = await api("/api/examinations", { body }); r.push(`/exams/${d.exam._id}`); } catch (e) { toast((e as Error).message, "error"); setBusy(false); } };
  const ok = f.school && f.name.length >= 2 && f.standard && f.subject && f.passingMarks <= f.maxMarks;
  if (!schools.length) return <><PageHeader title="Create question paper" /><Card className="p-6 text-sm text-slate2">Create a <Link className="text-accent" href="/schools">school profile</Link> first.</Card></>;
  return (<><PageHeader title="Create question paper" sub="Start with the basics. You will set up chapters, marks and the blueprint in the workspace." />
    <Card className="max-w-3xl p-5"><div className="grid gap-4 sm:grid-cols-2">
      <Field label="School"><Select value={f.school} onChange={e => set("school", e.target.value)}><option value="">Select…</option>{schools.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</Select></Field>
      <Field label="Examination name"><Input value={f.name} onChange={e => set("name", e.target.value)} placeholder="First Unit Test" /></Field>
      <Field label="Standard"><Input value={f.standard} onChange={e => set("standard", e.target.value)} placeholder="10" /></Field><Field label="Subject"><Input value={f.subject} onChange={e => set("subject", e.target.value)} /></Field>
      <Field label="Examination date"><Input type="date" value={f.date} onChange={e => set("date", e.target.value)} /></Field><Field label="Academic year"><Input value={f.academicYear} onChange={e => set("academicYear", e.target.value)} /></Field>
      <Field label="Duration (minutes)"><Input type="number" min={5} value={f.durationMin} onChange={e => set("durationMin", +e.target.value)} /></Field>
      <Field label="Maximum marks" hint="Common choices: 40 or 80"><Input type="number" min={1} value={f.maxMarks} onChange={e => set("maxMarks", +e.target.value)} /></Field>
      <Field label="Passing marks" error={f.passingMarks > f.maxMarks ? "Cannot exceed maximum marks" : undefined}><Input type="number" min={0} value={f.passingMarks} onChange={e => set("passingMarks", +e.target.value)} /></Field>
      <Field label="Academic source" hint={sources.length ? "Chapters come from the source" : "No source with chapters yet — add one under Academic Sources"}><Select value={f.source} onChange={e => set("source", e.target.value)}><option value="">Choose later</option>{sources.map(s => <option key={s._id} value={s._id}>{s.title}{s.approved ? "" : " (not approved)"}</option>)}</Select></Field>
    </div><div className="mt-5 flex justify-end"><Button variant="primary" disabled={!ok} loading={busy} onClick={submit}>Continue to workspace</Button></div></Card></>);
}
