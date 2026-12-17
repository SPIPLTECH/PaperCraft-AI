"use client";
import Link from "next/link"; import { useParams } from "next/navigation"; import { useEffect, useState } from "react"; import { FilePlus2, Plus, Sparkles, Trash2 } from "lucide-react";
import { api } from "@/lib/client"; import type { ChapterT, SourceT } from "@/types"; import { Button, Card, Field, Input, PageHeader, Skeleton, Textarea, useToast } from "@/components/ui";
export default function SourceDetail() {
  const { id } = useParams<{ id: string }>(); const toast = useToast(); const [s, setS] = useState<SourceT | null>(null); const [ch, setCh] = useState<ChapterT[]>([]); const [busy, setBusy] = useState(""); const [dirty, setDirty] = useState(false);
  const load = () => api(`/api/sources/${id}`).then(d => { setS(d.source); setCh(d.source.chapters ?? []); setDirty(false); }); useEffect(() => { load(); }, [id]);
  const upd = (i: number, c: ChapterT) => { setCh(ch.map((x, k) => (k === i ? c : x))); setDirty(true); };
  const save = async () => { setBusy("save"); try { const clean = ch.filter(c => c.name.trim()).map(c => ({ ...c, topics: c.topics.filter(t => t.name.trim()), learningOutcomes: c.learningOutcomes.map(x => x.trim()).filter(Boolean) })); await api(`/api/sources/${id}`, { method: "PATCH", body: { chapters: clean, approved: true } }); toast("Changes saved"); load(); } catch (e) { toast((e as Error).message, "error"); } finally { setBusy(""); } };
  const extract = async () => { setBusy("ai"); try { const d = await api(`/api/sources/${id}/extract`, { method: "POST", body: {} }); setS(d.source); setCh(d.source.chapters); setDirty(false); toast("Chapters re-identified."); } catch (e) { toast((e as Error).message, "error"); } finally { setBusy(""); } };
  if (!s) return <Skeleton className="h-64" />;
  return (<>
    <PageHeader title={s.title} sub={`${s.kind.replace("_", " ")} · Std ${s.standard || "–"} · ${s.subject || "–"}${s.pageCount ? ` · ${s.pageCount} pages` : ""}`} actions={<>{s.status === "extracted" && s.kind !== "manual" && <Button loading={busy === "ai"} onClick={extract}><Sparkles className="h-4 w-4" />Re-identify with AI</Button>}<Button loading={busy === "save"} disabled={!dirty} onClick={save}>Save changes</Button>{ch.length > 0 && <Link href={`/exams/new?source=${id}`}><Button variant="primary" disabled={dirty}><FilePlus2 className="h-4 w-4" />Create question paper</Button></Link>}</>} />
    <p className="mb-4 text-sm text-slate2">These chapters were detected automatically and are ready to use. You can edit, add or remove chapters at any time{dirty ? " — save your changes before creating a paper" : ""}.</p>
    <div className="space-y-3">{ch.map((c, i) => <Card key={i} className="p-4"><div className="grid gap-3 md:grid-cols-2">
      <div className="space-y-3"><Field label={`Chapter ${i + 1}`}><Input value={c.name} onChange={e => upd(i, { ...c, name: e.target.value })} /></Field><Field label="Learning outcomes (one per line, if stated in the source)"><Textarea value={c.learningOutcomes.join("\n")} onChange={e => upd(i, { ...c, learningOutcomes: e.target.value.split("\n") })} /></Field></div>
      <div><Field label="Topics (one per line; subtopics after a colon, separated by semicolons)"><Textarea className="min-h-[130px]" value={c.topics.map(t => t.name + (t.subtopics.length ? ": " + t.subtopics.join("; ") : "")).join("\n")} onChange={e => upd(i, { ...c, topics: e.target.value.split("\n").map(l => { const [n, r] = l.split(":"); return { name: n ?? "", subtopics: r ? r.split(";").map(x => x.trim()).filter(Boolean) : [] }; }) })} /></Field></div></div>
      <div className="mt-2 text-right"><Button size="sm" variant="ghost" onClick={() => { setCh(ch.filter((_, k) => k !== i)); setDirty(true); }}><Trash2 className="h-3.5 w-3.5" />Remove chapter</Button></div></Card>)}
      <Button onClick={() => { setCh([...ch, { name: "", topics: [], learningOutcomes: [] }]); setDirty(true); }}><Plus className="h-4 w-4" />Add chapter</Button></div>
  </>);
}
