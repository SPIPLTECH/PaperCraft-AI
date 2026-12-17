"use client";
import Link from "next/link"; import { useEffect, useRef, useState } from "react"; import { BookOpen, FilePlus2, FileText, Plus, RotateCw, Trash2, Upload, X } from "lucide-react"; import { CheckmarkCircle } from "@/components/icons";
import { api } from "@/lib/client"; import { BOARDS, LANGS } from "@/lib/constants"; import type { SourceT } from "@/types";
import { Badge, Button, Card, Confirm, Empty, Field, Input, Modal, PageHeader, Select, Skeleton, useToast } from "@/components/ui";
const KINDS = [["syllabus", "Syllabus"], ["textbook", "Textbook"], ["chapter", "Chapter PDF"], ["notes", "Teacher notes"], ["previous_paper", "Previous question paper"], ["question_bank", "Question bank"]];
export default function Sources() {
  const toast = useToast(); const [list, setList] = useState<SourceT[] | null>(null); const [open, setOpen] = useState(false); const [manual, setManual] = useState(false); const [busy, setBusy] = useState(""); const [del, setDel] = useState<SourceT | null>(null); const [ready, setReady] = useState<SourceT | null>(null);
  const [f, setF] = useState({ title: "", kind: "textbook", board: BOARDS[0], standard: "", subject: "", language: "english" }); const [file, setFile] = useState<File | null>(null); const ref = useRef<HTMLInputElement>(null);
  const load = () => api("/api/sources").then(d => setList(d.sources)); useEffect(() => { load(); }, []);
  const submit = async () => {
    setBusy("upload");
    try {
      let r;
      if (manual) r = await api("/api/sources", { body: { ...f, kind: "manual" } });
      else { const fd = new FormData(); Object.entries(f).forEach(([k, v]) => fd.append(k, v)); fd.append("file", file!); r = await api("/api/sources", { body: fd }); }
      setOpen(false); setFile(null);
      if (r.source.status === "failed") toast(r.source.error, "error");
      else if (!manual) { toast("Text extracted. Identifying chapters…", "info"); setBusy("extract"); try { const d = await api(`/api/sources/${r.source._id}/extract`, { method: "POST", body: {} }); setReady(d.source); load(); toast("Source is ready. You can create a question paper from it now."); } catch (e) { toast(`Chapter detection failed: ${(e as Error).message}. You can add chapters manually.`, "error"); } }
      else toast("Source created. Add chapters manually.");
      load();
    } catch (e) { toast((e as Error).message, "error"); } finally { setBusy(""); }
  };
  const retry = async (s: SourceT) => {
    setBusy("retry:" + s._id);
    try { const d = await api(`/api/sources/${s._id}/extract`, { method: "POST", body: {} }); setReady(d.source); toast("Source is ready. You can create a question paper from it now."); }
    catch (e) { toast((e as Error).message, "error"); } finally { setBusy(""); load(); }
  };
  const tone = (s: SourceT) => s.status === "failed" ? "danger" : s.chapters?.length ? "ok" : s.status === "uploaded" ? "accent" : "neutral";
  const label = (s: SourceT) => s.status === "failed" ? "Failed" : s.chapters?.length ? "Ready" : s.status === "uploaded" ? "Processing" : "No chapters";
  return (<>
    <PageHeader title="Academic sources" sub="Upload a syllabus, textbook or notes. As soon as chapters are found you can create a paper from it." actions={<><Button onClick={() => { setManual(true); setOpen(true); }}>Enter chapters manually</Button><Button variant="primary" onClick={() => { setManual(false); setOpen(true); }}><Upload className="h-4 w-4" />Upload source</Button></>} />
    {busy === "extract" && <div className="mb-3 flex items-center gap-2 rounded-md border border-[#B4D6FA] bg-brand-tint px-3 py-2.5 text-sm text-ink"><span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />Identifying chapters and topics with AI. This can take a minute…</div>}
    {ready && <div className="mb-3 flex flex-wrap items-center gap-3 rounded-md border border-[#9FD89F] bg-[#F1FAF1] px-3 py-2.5 text-sm text-ink"><CheckmarkCircle className="h-5 w-5 shrink-0 text-ok" /><span className="flex-1"><b>{ready.title}</b> is ready with {ready.chapters.length} chapters.</span><Link href={`/exams/new?source=${ready._id}`}><Button size="sm" variant="primary"><FilePlus2 className="h-3.5 w-3.5" />Create question paper</Button></Link><button onClick={() => setReady(null)} aria-label="Dismiss" className="rounded p-1 text-muted hover:bg-black/5"><X className="h-4 w-4" /></button></div>}
    {!list ? <Skeleton className="h-40" /> : !list.length ? <Card><Empty icon={<BookOpen className="h-8 w-8" />} title="No academic sources" text="Upload a syllabus, textbook, chapter PDF, notes or a scanned page (PNG/JPG)." action={<Button variant="primary" onClick={() => { setManual(false); setOpen(true); }}>Upload source</Button>} /></Card> :
      <Card><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b border-line text-left text-xs text-muted"><tr><th className="px-4 py-2.5 font-medium">Title</th><th className="px-4 py-2.5 font-medium">Type</th><th className="px-4 py-2.5 font-medium">Std / Subject</th><th className="px-4 py-2.5 font-medium">Chapters</th><th className="px-4 py-2.5 font-medium">Status</th><th /></tr></thead>
        <tbody className="divide-y divide-line">{list.map(s => <tr key={s._id} className="hover:bg-canvas"><td className="px-4 py-3"><Link href={`/sources/${s._id}`} className="flex items-center gap-2 font-medium text-navy"><FileText className="h-4 w-4 text-muted" />{s.title}</Link>{s.status === "failed" && <div className="mt-1 text-xs text-danger">{s.error}</div>}</td><td className="px-4 py-3 text-slate2">{s.kind.replace("_", " ")}</td><td className="px-4 py-3 text-slate2">{s.standard || "–"} · {s.subject || "–"}</td><td className="px-4 py-3 text-slate2">{s.chapters?.length ?? 0}</td><td className="px-4 py-3"><Badge tone={tone(s) as any}>{label(s)}</Badge></td><td className="px-4 py-3 text-right"><div className="flex items-center justify-end gap-1">{s.chapters?.length > 0 && <Link href={`/exams/new?source=${s._id}`}><Button size="sm"><FilePlus2 className="h-3.5 w-3.5" />Create paper</Button></Link>}{s.status === "failed" && <Button size="sm" variant="secondary" disabled={busy === "retry:" + s._id} onClick={() => retry(s)}><RotateCw className={`h-3.5 w-3.5 ${busy === "retry:" + s._id ? "animate-spin" : ""}`} />{busy === "retry:" + s._id ? "Retrying…" : "Retry"}</Button>}<Button size="sm" variant="ghost" aria-label="Delete source" onClick={() => setDel(s)}><Trash2 className="h-3.5 w-3.5" /></Button></div></td></tr>)}</tbody></table></div></Card>}
    <Modal open={open} onClose={() => setOpen(false)} title={manual ? "Enter chapters manually" : "Upload academic source"} footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" loading={busy === "upload"} disabled={!f.title || (!manual && !file)} onClick={submit}>{manual ? "Create source" : "Upload & extract"}</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title" className="sm:col-span-2"><Input value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="e.g. Science Part 1 – Std 10 Textbook" /></Field>
        {!manual && <Field label="Source type"><Select value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>}
        <Field label="Board"><Select value={f.board} onChange={e => setF({ ...f, board: e.target.value })}>{BOARDS.map(b => <option key={b}>{b}</option>)}</Select></Field>
        <Field label="Standard"><Input value={f.standard} onChange={e => setF({ ...f, standard: e.target.value })} placeholder="10" /></Field><Field label="Subject"><Input value={f.subject} onChange={e => setF({ ...f, subject: e.target.value })} /></Field>
        <Field label="Document language (for scanned images)"><Select value={f.language} onChange={e => setF({ ...f, language: e.target.value })}>{LANGS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}</Select></Field>
        {!manual && <div className="sm:col-span-2"><input ref={ref} type="file" hidden accept=".pdf,.docx,.txt,.png,.jpg,.jpeg" onChange={e => setFile(e.target.files?.[0] ?? null)} /><Button onClick={() => ref.current?.click()}><Plus className="h-4 w-4" />{file ? file.name : "Choose file (PDF, DOCX, TXT, PNG, JPG)"}</Button><p className="mt-1 text-[11px] text-muted">Text PDFs keep page references. Scanned PDFs and images are read with OCR (first 25 pages), which can take a few minutes.</p></div>}
      </div>
    </Modal>
    <Confirm open={!!del} danger title="Delete source" text={`Delete “${del?.title}” and its extracted text? Existing examinations keep their questions.`} confirmLabel="Delete" onClose={() => setDel(null)} onConfirm={async () => { await api(`/api/sources/${del!._id}`, { method: "DELETE" }); toast("Source deleted"); load(); }} />
  </>);
}
