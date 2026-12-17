"use client";
import { useParams, useSearchParams } from "next/navigation"; import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"; import { CheckCircle2, Loader2 } from "lucide-react";
import { api, cx } from "@/lib/client"; import { validateAllSets } from "@/lib/validate"; import type { Exam, Issue, Question, SchoolT } from "@/types"; import type { DocKind } from "@/lib/paper";
import { Badge, Skeleton, useToast } from "@/components/ui"; import type { WS } from "@/components/exam/ctx"; import type { Quota } from "@/components/QuotaNote";
import SetupPanel from "@/components/exam/SetupPanel"; import BlueprintPanel from "@/components/exam/BlueprintPanel"; import QuestionsPanel from "@/components/exam/QuestionsPanel"; import ChecksPanel from "@/components/exam/ChecksPanel"; import PreviewPanel from "@/components/exam/PreviewPanel";

const KEYS = ["school", "source", "name", "season", "standard", "subject", "date", "academicYear", "durationMin", "maxMarks", "passingMarks", "printPassing", "paperLanguage", "keyLanguage", "examMode", "sets", "instructions", "mode", "scope", "chapters", "rows", "difficultyShares", "setMode", "bloomShares", "competency", "timeOverrideMin", "answerSpace", "layout"];
function Workspace() {
  const { id } = useParams<{ id: string }>(); const sp = useSearchParams(); const toast = useToast();
  const [exam, setExam] = useState<Exam | null>(null); const [school, setSchool] = useState<SchoolT | null>(null); const [source, setSource] = useState<WS["source"]>(null); const [questions, setQuestions] = useState<Question[]>([]);
  const [aiIssues, setAiIssues] = useState<Issue[]>([]); const [save, setSave] = useState<"saved" | "saving" | "error">("saved"); const [step, setStep] = useState<"setup" | "blueprint" | "preview">("blueprint"); const [tab, setTab] = useState<"blueprint" | "questions" | "checks">("blueprint");
  const [quota, setQuota] = useState<Quota | null>(null); useEffect(() => { api("/api/usage/daily").then(d => setQuota(d.quota)).catch(() => {}); }, []);
  const [activeSet, setActiveSet] = useState(""); const pending = useRef<Record<string, unknown>>({}); const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined); const initDoc = (["key", "scheme"].includes(sp.get("tab") ?? "") ? sp.get("tab") : "paper") as DocKind;
  const load = useCallback(async () => { const d = await api(`/api/examinations/${id}`); setExam(d.exam); setSchool(d.school); setSource(d.source); setQuestions(d.questions); }, [id]);
  useEffect(() => { load().catch(e => toast(e.message, "error")); if (sp.get("tab")) setStep("preview"); }, [load]); // eslint-disable-line
  const flush = useCallback(async () => { clearTimeout(timer.current); const body = pending.current; if (!Object.keys(body).length) return; pending.current = {}; setSave("saving"); try { await api(`/api/examinations/${id}`, { method: "PATCH", body }); setSave("saved"); } catch (e) { setSave("error"); pending.current = { ...body, ...pending.current }; toast(`Not saved: ${(e as Error).message}`, "error"); throw e; } }, [id, toast]);
  const patch = useCallback((p: Partial<Exam>) => { const clean: Record<string, unknown> = {}; for (const k of Object.keys(p)) if (KEYS.includes(k)) clean[k] = (p as any)[k]; setExam(e => (e ? { ...e, ...p } : e)); pending.current = { ...pending.current, ...clean }; setSave("saving"); clearTimeout(timer.current); timer.current = setTimeout(() => flush().catch(() => {}), 800); }, [flush]);
  useEffect(() => { const h = () => { if (Object.keys(pending.current).length) flush().catch(() => {}); }; window.addEventListener("beforeunload", h); return () => window.removeEventListener("beforeunload", h); }, [flush]);
  const issues = useMemo(() => (exam ? validateAllSets(exam, questions) : []), [exam, questions]);
  if (!exam) return <div className="grid gap-4 xl:grid-cols-3"><Skeleton className="h-96" /><Skeleton className="h-96" /><Skeleton className="h-96" /></div>;
  const ws: WS = { exam, school, source, questions, setQuestions, patch, flush, reload: load, issues, aiIssues, setAiIssues, activeSet: exam.sets.includes(activeSet) ? activeSet : exam.sets[0], setActiveSet, goTab: setTab, quota, setQuota };
  const errs = issues.filter(i => i.level === "error").length + aiIssues.filter(i => i.level === "error").length; const warns = issues.filter(i => i.level === "warning").length + aiIssues.length;
  const readOnly = exam.status === "archived";
  const panel = "rounded-lg border border-line bg-white shadow-card xl:h-[calc(100vh-9rem)] xl:overflow-y-auto";
  return (<div>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-2"><h1 className="truncate text-xl font-semibold text-ink">{exam.name}</h1><Badge tone={exam.status === "final" ? "ok" : exam.status === "archived" ? "neutral" : "warn"}>{exam.status}</Badge></div>
      <div className="flex items-center gap-1.5 text-xs text-muted">{save === "saving" ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Saving…</> : save === "error" ? <span className="text-danger">Not saved</span> : <><CheckCircle2 className="h-3.5 w-3.5 text-ok" />Saved</>}</div></div>
    {exam.status === "final" && <div className="mb-3 rounded-md border border-line bg-white p-2.5 text-xs text-slate2">This examination is finalized. You can still edit it; run the checks and finalize again to update your bank.</div>}
    {readOnly && <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-warn">This examination is archived. Restore it from My Examinations to keep working.</div>}
    <div className="mb-3 grid grid-cols-3 gap-1 rounded-lg bg-white p-1 text-xs shadow-card xl:hidden">{([["setup", "1 · Setup"], ["blueprint", "2 · Blueprint"], ["preview", "3 · Preview"]] as const).map(([v, l]) => <button key={v} onClick={() => setStep(v)} className={cx("rounded py-2", step === v ? "bg-brand font-semibold text-white" : "text-slate2")}>{l}</button>)}</div>
    <fieldset disabled={readOnly} className="min-w-0 border-0 p-0"><div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1.15fr)_minmax(0,1fr)]">
      <section aria-label="Examination setup" className={cx(panel, "p-4", step !== "setup" && "hidden xl:block")}><h2 className="mb-3 text-sm font-semibold text-navy">Examination setup</h2><SetupPanel ws={ws} /></section>
      <section aria-label="Paper blueprint" className={cx(panel, step !== "blueprint" && "hidden xl:block")}>
        <div className="sticky top-0 z-10 flex items-center gap-1 border-b border-line bg-white px-3 pt-2">{([["blueprint", "Blueprint"], ["questions", `Questions${questions.length ? ` (${questions.length})` : ""}`], ["checks", "Checks"]] as const).map(([v, l]) => <button key={v} onClick={() => setTab(v)} className={cx("relative px-3 py-2.5 text-sm transition-colors", tab === v ? "font-semibold text-ink after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-full after:bg-brand" : "text-slate2 hover:text-ink")}>{l}{v === "checks" && (errs > 0 ? <span className="ml-1.5 rounded bg-red-50 px-1.5 text-[10px] text-danger">{errs}</span> : warns > 0 ? <span className="ml-1.5 rounded bg-amber-50 px-1.5 text-[10px] text-warn">{warns}</span> : null)}</button>)}</div>
        <div className="p-4">{tab === "blueprint" ? <BlueprintPanel ws={ws} /> : tab === "questions" ? <QuestionsPanel ws={ws} /> : <ChecksPanel ws={ws} />}</div></section>
      <section aria-label="Live paper preview" className={cx(panel, "p-4", step !== "preview" && "hidden xl:block")}><h2 className="mb-3 text-sm font-semibold text-navy">Live preview</h2><PreviewPanel ws={ws} initialDoc={initDoc} /></section>
    </div></fieldset></div>);
}
export default function Page() { return <Suspense><Workspace /></Suspense>; }
