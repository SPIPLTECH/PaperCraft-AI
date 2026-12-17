"use client";
import { useState } from "react"; import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { api, ApiErr } from "@/lib/client"; import type { Issue } from "@/types"; import { Button, Modal, useToast } from "@/components/ui"; import type { WS } from "./ctx";
/** Marks the paper final and saves its questions to the bank. Blocking errors are listed instead; remaining warnings ask for confirmation. */
export default function FinalizeButton({ ws }: { ws: WS }) {
  const toast = useToast(); const [busy, setBusy] = useState(false); const [list, setList] = useState<{ kind: "error" | "warning"; issues: Issue[] } | null>(null);
  const errors = ws.issues.filter(i => i.level === "error"); const final = ws.exam.status === "final";
  const label = (q?: string) => { if (!q) return ""; const row = ws.exam.rows.findIndex(r => ws.questions.find(x => x._id === q)?.rowId === r.id); const qs = ws.questions.filter(x => x.rowId === ws.exam.rows[row]?.id).sort((a, b) => a.order - b.order); return row >= 0 ? `Q.${row + 1} (${qs.findIndex(x => x._id === q) + 1})` : ""; };
  const finalize = async (accept: boolean) => {
    setBusy(true);
    try { await ws.flush(); await api(`/api/examinations/${ws.exam._id}/finalize`, { body: { acceptWarnings: accept } }); toast("Examination finalized and questions saved to your bank."); setList(null); await ws.reload(); }
    catch (e) { if (e instanceof ApiErr && e.status === 409) setList({ kind: "warning", issues: e.data.issues.filter((i: Issue) => i.level === "warning") }); else toast((e as Error).message, "error"); }
    finally { setBusy(false); }
  };
  const row = (i: Issue, k: number) => <li key={k} className="flex items-start gap-2 py-2 text-sm">{i.level === "error" ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" />}<span className="text-ink">{i.questionId && <span className="mr-1 font-semibold text-slate2">{label(i.questionId)}</span>}{i.message}</span></li>;
  return (<>
    <Button size="sm" variant={final ? "secondary" : "primary"} loading={busy} disabled={!ws.questions.length || final || ws.exam.status === "archived"} onClick={() => (errors.length ? setList({ kind: "error", issues: errors }) : finalize(false))}><CheckCircle2 className="h-3.5 w-3.5" />{final ? "Finalized" : "Finalize paper"}</Button>
    <Modal open={!!list} onClose={() => setList(null)} title={list?.kind === "error" ? "Fix these before finalizing" : "Finalize with warnings?"}
      footer={list?.kind === "error" ? <Button variant="primary" onClick={() => setList(null)}>OK</Button> : <><Button onClick={() => setList(null)}>Go back</Button><Button variant="primary" loading={busy} onClick={() => finalize(true)}>Finalize anyway</Button></>}>
      <p className="mb-2 text-sm text-slate2">{list?.kind === "error" ? "The paper has problems that must be fixed first." : "These warnings remain. You can finalize and keep them if you are satisfied."}</p>
      <ul className="max-h-60 divide-y divide-line overflow-y-auto">{list?.issues.map(row)}</ul>
    </Modal></>);
}
