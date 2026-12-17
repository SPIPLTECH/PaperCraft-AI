"use client";
import Link from "next/link"; import { useSearchParams } from "next/navigation"; import { Suspense, useState } from "react"; import { Logo } from "./icons";
import { api } from "@/lib/client"; import { Button, Field, Input } from "./ui";
function Inner({ mode }: { mode: "forgot" | "reset" }) {
  const token = useSearchParams().get("token") ?? ""; const [v, setV] = useState(""); const [done, setDone] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [dev, setDev] = useState("");
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(""); try { const d = mode === "forgot" ? await api("/api/auth/forgot", { body: { email: v } }) : await api("/api/auth/reset", { body: { token, password: v } }); setDone(mode === "forgot" ? d.message : "Password updated. You can log in now."); if (d.devLink) setDev(d.devLink); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); } };
  return (<div className="auth-bg flex min-h-screen items-center justify-center p-4"><div className="w-full max-w-[440px] animate-pop-in">
    <form onSubmit={submit} className="space-y-4 rounded-lg bg-white p-8 shadow-xl sm:p-11">
      <div className="flex items-center gap-2"><Logo className="h-7 w-7" /><span className="text-[15px] font-semibold text-slate2">PaperCraft AI</span></div>
      <div><h1 className="text-2xl font-semibold text-ink">{mode === "forgot" ? "Recover your account" : "Set a new password"}</h1><p className="mt-1 text-sm text-muted">{mode === "forgot" ? "We’ll email you a link to reset your password." : "Choose a strong password you don’t use elsewhere."}</p></div>
      {done ? <><p className="rounded-md bg-[#F1FAF1] px-3 py-2 text-sm text-ok">{done}</p>{dev && <p className="break-all rounded bg-canvas p-2 text-xs text-slate2">Development mode (no email server configured): <a className="text-accent" href={dev}>{dev}</a></p>}</> : <>
        {mode === "reset" && !token && <p className="text-sm text-danger">This link is missing its token. Request a new reset link.</p>}
        <Field label={mode === "forgot" ? "Email" : "New password"} hint={mode === "reset" ? "At least 8 characters" : undefined}><Input required type={mode === "forgot" ? "email" : "password"} minLength={mode === "reset" ? 8 : undefined} value={v} onChange={e => setV(e.target.value)} /></Field>
        {err && <p role="alert" className="rounded-md bg-[#FDF3F4] px-3 py-2 text-sm text-danger">{err}</p>}<div className="flex justify-end pt-2"><Button variant="primary" type="submit" loading={busy} disabled={mode === "reset" && !token} className="min-w-[108px]">{mode === "forgot" ? "Send reset link" : "Update password"}</Button></div></>}
      <p className="pt-1 text-[13px]"><Link className="text-brand hover:underline" href="/login">Back to sign in</Link></p>
    </form></div></div>);
}
export default function ForgotReset({ mode }: { mode: "forgot" | "reset" }) { return <Suspense><Inner mode={mode} /></Suspense>; }
