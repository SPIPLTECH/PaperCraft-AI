"use client";
import { useState } from "react"; import { Eye, EyeOff, FileText, Lock, Pencil, Plus, RefreshCw, Replace, Sparkles, Trash2, Unlock } from "lucide-react";
import { api, cx } from "@/lib/client"; import { BLOOMS, DIFFICULTIES, QTYPES, qtype } from "@/lib/constants"; import { answerText } from "@/lib/paper"; import type { Question } from "@/types";
import { Badge, Button, Card, Confirm, Empty, Field, Input, Modal, Select, Textarea, useToast } from "@/components/ui"; import type { WS } from "./ctx";

const toForm = (q: Partial<Question>) => ({ ...q, optionsText: (q.options ?? []).join("\n"), pairsText: (q.pairs ?? []).map(p => `${p.left} | ${p.right}`).join("\n"), altText: (q.altAnswers ?? []).join("\n"), markingText: (q.marking ?? []).map(m => `${m.step} | ${m.marks}`).join("\n") });
const fromForm = (f: any) => ({
  text: f.text, type: f.type, answer: f.answer ?? "", explanation: f.explanation ?? "", marks: +f.marks, difficulty: f.difficulty, bloom: f.bloom, chapter: f.chapter ?? "", topic: f.topic ?? "",
  options: qtype(f.type).options ? f.optionsText.split("\n").map((x: string) => x.trim()).filter(Boolean) : [],
  pairs: f.type === "MATCH" ? f.pairsText.split("\n").map((l: string) => { const [a, ...b] = l.split("|"); return { left: (a ?? "").trim(), right: b.join("|").trim() }; }).filter((p: any) => p.left && p.right) : [],
  altAnswers: f.altText.split("\n").map((x: string) => x.trim()).filter(Boolean),
  marking: f.markingText.split("\n").map((l: string) => { const i = l.lastIndexOf("|"); return i < 0 ? null : { step: l.slice(0, i).trim(), marks: parseFloat(l.slice(i + 1)) }; }).filter((m: any) => m && m.step && m.marks > 0),
});

export default function QuestionsPanel({ ws }: { ws: WS }) {
  const { exam: e } = ws; const act = ws.activeSet; const questions = ws.questions.filter(q => q.setLabel === act || (!q.setLabel && act === e.sets[0])); const eq = e.setMode === "equivalent" && e.sets.length > 1; const isBase = act === e.sets[0]; const toast = useToast(); const [show, setShow] = useState<Record<string, boolean>>({}); const [form, setForm] = useState<any>(null); const [busy, setBusy] = useState(""); const [alts, setAlts] = useState<{ q: Question; list: any[] } | null>(null); const [del, setDel] = useState<Question | null>(null); const [regen, setRegen] = useState<Question | null>(null); const [instr, setInstr] = useState("");
  const replace = (q: Question) => ws.setQuestions(p => p.map(x => (x._id === q._id ? q : x)));
  const run = async (key: string, fn: () => Promise<void>) => { setBusy(key); try { await fn(); } catch (x: any) { toast(x.message, "error"); } finally { setBusy(""); } };
  const toggleLock = (q: Question) => run(q._id + "l", async () => { const d = await api(`/api/questions/${q._id}`, { method: "PATCH", body: { locked: !q.locked } }); replace(d.question); });
  const doRegen = (q: Question, confirmLocked: boolean) => run(q._id + "r", async () => { const d = await api(`/api/questions/${q._id}/regenerate`, { body: { instruction: instr || undefined, confirmLocked } }); replace(d.question); toast("Question regenerated"); setRegen(null); setInstr(""); });
  const getAlts = (q: Question) => run(q._id + "a", async () => { const d = await api(`/api/questions/${q._id}/alternatives`, { method: "POST", body: {} }); setAlts({ q, list: d.alternatives }); });
  const useAlt = (a: any) => run("applyAlt", async () => { const q = alts!.q; const d = await api(`/api/questions/${q._id}`, { method: "PATCH", body: { text: a.text, options: a.options, pairs: a.pairs, answer: a.answer, altAnswers: a.altAnswers, explanation: a.explanation, marking: a.marking, bloom: a.bloom, topic: a.topic, sourceRef: a.sourceRef ?? null, ...(q.locked ? { locked: false } : {}) } }); replace(d.question); setAlts(null); toast("Question replaced"); });
  const remove = (q: Question) => run(q._id + "d", async () => { await api(`/api/questions/${q._id}${q.locked ? "?confirm=1" : ""}`, { method: "DELETE" }); ws.setQuestions(p => p.filter(x => x._id !== q._id)); toast("Question removed"); });
  const save = () => run("save", async () => {
    const body = fromForm(form);
    if (form._id) { const d = await api(`/api/questions/${form._id}`, { method: "PATCH", body: { ...body, ...(form.locked ? { locked: false } : {}) } }); replace(d.question); }
    else { const d = await api(`/api/examinations/${e._id}/questions`, { body: { ...body, rowId: form.rowId, setLabel: form.setLabel ?? act } }); ws.setQuestions(p => [...p, d.question]); }
    setForm(null); toast("Saved");
  });
  const aiAnswer = () => run("ai", async () => { if (!form._id) return toast("Save the question first, then generate its answer.", "info"); await api(`/api/questions/${form._id}`, { method: "PATCH", body: { ...fromForm(form), ...(form.locked ? { locked: false } : {}) } }); const d = await api(`/api/questions/${form._id}/answer`, { method: "POST", body: {} }); const s = d.suggestion; setForm({ ...form, answer: s.answer, explanation: s.explanation, altText: s.altAnswers.join("\n"), markingText: s.marking.map((m: any) => `${m.step} | ${m.marks}`).join("\n") }); toast("AI suggestion loaded. Review and save.", "info"); });
  const f = (k: string, v: any) => setForm({ ...form, [k]: v }); const chapters = e.chapters.filter(c => c.selected).map(c => c.name);

  if (!e.rows.length) return <Empty icon={<FileText className="h-8 w-8" />} title="No blueprint yet" text="Add question types in the Blueprint tab." />;
  return (
    <div className="space-y-6">
      {eq && <div className="flex flex-wrap items-center gap-2"><div className="flex gap-1 rounded-md bg-canvas p-1 text-xs">{e.sets.map(s => <button key={s} onClick={() => ws.setActiveSet(s)} className={cx("rounded px-3 py-1.5", act === s ? "bg-white font-medium text-navy shadow-card" : "text-slate2")}>Set {s}</button>)}</div>
        {!isBase && <><Button loading={busy === "gset"} onClick={() => run("gset", async () => { await ws.flush(); const d = await api(`/api/examinations/${e._id}/generate-set`, { body: { set: act } }); ws.setQuestions(d.questions); if (d.quota) ws.setQuota(d.quota); toast(`${d.created} questions generated for Set ${act}${d.failed ? `, ${d.failed} failed. Run again to fill them` : ""}.`, d.failed ? "error" : "ok"); })}><Sparkles className="h-4 w-4" />{questions.length ? "Generate missing questions" : `Generate Set ${act} from Set ${e.sets[0]}`}</Button>
          {questions.length > 0 && <Button onClick={() => run("gset", async () => { await ws.flush(); const d = await api(`/api/examinations/${e._id}/generate-set`, { body: { set: act, regenerate: true } }); ws.setQuestions(d.questions); if (d.quota) ws.setQuota(d.quota); toast(`Set ${act} regenerated (locked questions kept).`); })}>Regenerate unlocked</Button>}</>}</div>}
      {!questions.length && <Card><Empty icon={<Sparkles className="h-8 w-8" />} title="No questions yet" text="Generate questions from the Blueprint tab, or add them manually to any section below." /></Card>}
      {e.rows.map((r, ri) => { const qs = questions.filter(q => q.rowId === r.id).sort((a, b) => a.order - b.order); const t = qtype(r.type);
        return (<section key={r.id}>
          <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold text-navy">Q.{ri + 1} · {r.label || t.label} <span className="font-normal text-muted">— {qs.length}/{r.count} questions · {r.marksEach} mark{r.marksEach === 1 ? "" : "s"} each{r.attempt < r.count ? ` · attempt ${r.attempt}` : ""}</span></h3>
            <Button size="sm" onClick={() => setForm({ ...toForm({ setLabel: act, type: r.type, marks: r.marksEach, difficulty: "Moderate", bloom: "Remember", chapter: chapters[0] ?? "", text: "", answer: "" }), rowId: r.id })}><Plus className="h-3.5 w-3.5" />Insert manually</Button></div>
          <div className="space-y-2">{qs.map((q, i) => (
            <Card key={q._id} className={cx("p-3", q.locked && "border-accent/40")}>
              <div className="flex items-start gap-3"><span className="mt-0.5 w-6 shrink-0 text-sm font-medium text-slate2">{i + 1}.</span>
                <div className="min-w-0 flex-1"><p className="whitespace-pre-wrap text-sm text-ink">{q.text}</p>
                  {q.options.length > 0 && <ol className="mt-1 space-y-0.5 text-sm text-slate2">{q.options.map((o, k) => <li key={k}>{String.fromCharCode(97 + k)}) {o}</li>)}</ol>}
                  {q.pairs.length > 0 && <div className="mt-1 grid grid-cols-2 gap-x-4 text-sm text-slate2">{q.pairs.map((p, k) => <div key={k} className="contents"><span>{k + 1}) {p.left}</span><span>{p.right}</span></div>)}</div>}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5"><Badge tone="accent">{q.marks} mark{q.marks === 1 ? "" : "s"}</Badge><Badge tone={q.difficulty === "Easy" ? "ok" : q.difficulty === "Challenging" ? "warn" : "neutral"}>{q.difficulty}</Badge><Badge>{q.bloom}</Badge>{q.chapter && <Badge>{q.chapter}</Badge>}{q.topic && <Badge>{q.topic}</Badge>}{q.locked && <Badge tone="accent">Locked</Badge>}{q.edited && <Badge tone="warn">Edited</Badge>}{q.fromBank && <Badge tone="ok">From bank</Badge>}
                    {q.sourceRef ? <Badge>Source: {q.sourceRef.document}{q.sourceRef.page ? `, p. ${q.sourceRef.page}` : ""}</Badge> : <Badge tone="warn">No source reference</Badge>}</div>
                  {show[q._id] && <div className="mt-2 rounded border border-line bg-canvas p-2 text-sm"><div><span className="font-medium text-ink">Answer: </span>{answerText(q)}</div>{q.altAnswers.length > 0 && <div className="text-xs text-muted">Also accept: {q.altAnswers.join(" / ")}</div>}{q.explanation && <div className="mt-1 text-xs text-slate2">{q.explanation}</div>}{q.marking.length > 0 && <ul className="mt-1 text-xs text-slate2">{q.marking.map((m, k) => <li key={k}>• {m.step} — {m.marks}</li>)}</ul>}</div>}
                </div></div>
              <div className="mt-2 flex flex-wrap justify-end gap-1 border-t border-line pt-2">
                <Button size="sm" variant="ghost" onClick={() => setShow({ ...show, [q._id]: !show[q._id] })}>{show[q._id] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}{show[q._id] ? "Hide" : "Answer"}</Button>
                <Button size="sm" variant="ghost" onClick={() => setForm(toForm(q))} title={q.locked ? "Editing will unlock this question" : ""}><Pencil className="h-3.5 w-3.5" />Edit</Button>
                <Button size="sm" variant="ghost" loading={busy === q._id + "a"} onClick={() => getAlts(q)}><Replace className="h-3.5 w-3.5" />Alternatives</Button>
                <Button size="sm" variant="ghost" loading={busy === q._id + "r"} onClick={() => setRegen(q)}><RefreshCw className="h-3.5 w-3.5" />Regenerate</Button>
                <Button size="sm" variant="ghost" loading={busy === q._id + "l"} onClick={() => toggleLock(q)}>{q.locked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}{q.locked ? "Unlock" : "Lock"}</Button>
                <Button size="sm" variant="ghost" onClick={() => setDel(q)}><Trash2 className="h-3.5 w-3.5" />Remove</Button></div></Card>))}
            {!qs.length && <div className="rounded-md border border-dashed border-line p-4 text-center text-xs text-muted">No questions in this section yet.</div>}</div></section>); })}

      <Modal open={!!form} wide onClose={() => setForm(null)} title={form?._id ? "Edit question" : "Insert question"} footer={<><Button onClick={() => setForm(null)}>Cancel</Button><Button variant="primary" loading={busy === "save"} disabled={!form?.text || !(+form?.marks > 0)} onClick={save}>Save question</Button></>}>
        {form && <div className="grid gap-3 sm:grid-cols-4">
          {form.locked && <p className="rounded bg-blue-50 p-2 text-xs text-accent sm:col-span-4">This question is locked. Saving your edit will unlock it.</p>}
          <Field label="Question" className="sm:col-span-4"><Textarea className="min-h-[90px]" value={form.text} onChange={x => f("text", x.target.value)} /></Field>
          <Field label="Type"><Select value={form.type} onChange={x => f("type", x.target.value)}>{QTYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</Select></Field>
          <Field label="Marks" hint="Set in the blueprint"><Input type="number" readOnly disabled value={ws.exam.rows.find(r => r.id === form.rowId)?.marksEach ?? form.marks} /></Field>
          <Field label="Difficulty"><Select value={form.difficulty} onChange={x => f("difficulty", x.target.value)}>{DIFFICULTIES.map(d => <option key={d}>{d}</option>)}</Select></Field>
          <Field label="Bloom's level"><Select value={form.bloom} onChange={x => f("bloom", x.target.value)}>{BLOOMS.map(d => <option key={d}>{d}</option>)}</Select></Field>
          <Field label="Chapter" className="sm:col-span-2"><Select value={form.chapter} onChange={x => f("chapter", x.target.value)}><option value="">–</option>{chapters.map(c => <option key={c}>{c}</option>)}</Select></Field><Field label="Topic" className="sm:col-span-2"><Input value={form.topic ?? ""} onChange={x => f("topic", x.target.value)} /></Field>
          {qtype(form.type).options && <Field label="Options (one per line)" className="sm:col-span-4"><Textarea value={form.optionsText} onChange={x => f("optionsText", x.target.value)} /></Field>}
          {form.type === "MATCH" && <Field label="Pairs (left | right, one per line)" className="sm:col-span-4"><Textarea value={form.pairsText} onChange={x => f("pairsText", x.target.value)} /></Field>}
          <Field label={qtype(form.type).options ? "Correct answer (exact option text)" : "Answer"} className="sm:col-span-4"><Textarea value={form.answer ?? ""} onChange={x => f("answer", x.target.value)} /></Field>
          <Field label="Marking scheme (step | marks, one per line)" className="sm:col-span-2"><Textarea value={form.markingText} onChange={x => f("markingText", x.target.value)} /></Field><Field label="Acceptable alternative answers" className="sm:col-span-2"><Textarea value={form.altText} onChange={x => f("altText", x.target.value)} /></Field>
          <Field label="Explanation / solution" className="sm:col-span-4"><Textarea value={form.explanation ?? ""} onChange={x => f("explanation", x.target.value)} /></Field>
          {form._id && <div className="sm:col-span-4"><Button loading={busy === "ai"} onClick={aiAnswer}><Sparkles className="h-4 w-4" />Generate answer &amp; marking scheme with AI</Button><span className="ml-2 text-[11px] text-muted">Saves your wording first, then loads a suggestion for you to review.</span></div>}
        </div>}
      </Modal>
      <Modal open={!!alts} wide onClose={() => setAlts(null)} title="Alternative questions">{alts && <div className="space-y-3"><p className="text-xs text-muted">Pick one to replace the current question, which stays unchanged until you do.</p>{alts.list.map((a, i) => <Card key={i} className="p-3"><p className="whitespace-pre-wrap text-sm">{a.text}</p>{a.options?.length > 0 && <ol className="mt-1 text-sm text-slate2">{a.options.map((o: string, k: number) => <li key={k}>{String.fromCharCode(97 + k)}) {o}</li>)}</ol>}<div className="mt-2 flex items-center justify-between"><span className="text-xs text-muted">Answer: {a.answer || "(match pairs)"}</span><Button size="sm" variant="primary" loading={busy === "applyAlt"} onClick={() => useAlt(a)}>Use this question</Button></div></Card>)}</div>}</Modal>
      <Modal open={!!regen} onClose={() => setRegen(null)} title="Regenerate question" footer={<><Button onClick={() => setRegen(null)}>Cancel</Button><Button variant="primary" loading={!!regen && busy === regen._id + "r"} onClick={() => doRegen(regen!, true)}>{regen?.locked ? "Overwrite locked question" : "Regenerate"}</Button></>}>
        <div className="space-y-3 text-sm">{regen?.locked && <p className="rounded bg-amber-50 p-2 text-warn">This question is locked. Regenerating will overwrite it.</p>}<Field label="Instruction for the AI (optional)"><Input value={instr} onChange={x => setInstr(x.target.value)} placeholder="e.g. make it application-based" /></Field></div></Modal>
      <Confirm open={!!del} danger title="Remove question" text={del?.locked ? "This question is locked. Remove it anyway? The section will be one question short until you add or generate another." : "Remove this question? The section will be one question short until you add or generate another."} confirmLabel="Remove" onClose={() => setDel(null)} onConfirm={() => remove(del!)} />
    </div>);
}
