"use client";
import Link from "next/link"; import { useSearchParams } from "next/navigation"; import { Suspense, useState } from "react"; import { GraduationCap } from "lucide-react";
import { api } from "@/lib/client"; import { Button, Field, Input } from "./ui";
function Inner({ mode }: { mode: "forgot" | "reset" }) {
  const token = useSearchParams().get("token") ?? ""; const [v, setV] = useState(""); const [done, setDone] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [dev, setDev] = useState("");
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(""); try { const d = mode === "forgot" ? await api("/api/auth/forgot", { body: { email: v } }) : await api("/api/auth/reset", { body: { token, password: v } }); setDone(mode === "forgot" ? d.message : "Password updated. You can log in now."); if (d.devLink) setDev(d.devLink); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); } };
  return (<div className="flex min-h-screen items-center justify-center bg-canvas p-4"><div className="w-full max-w-sm">
    <div className="mb-6 flex items-center gap-2"><div className="rounded-md bg-navy p-2"><GraduationCap className="h-5 w-5 text-white" /></div><div className="text-base font-semibold text-navy">PaperCraft AI</div></div>
    <form onSubmit={submit} className="space-y-4 rounded-lg border border-line bg-white p-6 shadow-card"><h1 className="text-lg font-semibold text-navy">{mode === "forgot" ? "Forgot password" : "Set a new password"}</h1>
      {done ? <><p className="text-sm text-ok">{done}</p>{dev && <p className="break-all rounded bg-canvas p-2 text-xs text-slate2">Development mode (no email server configured): <a className="text-accent" href={dev}>{dev}</a></p>}</> : <>
        {mode === "reset" && !token && <p className="text-sm text-danger">This link is missing its token. Request a new reset link.</p>}
        <Field label={mode === "forgot" ? "Email" : "New password"} hint={mode === "reset" ? "At least 8 characters" : undefined}><Input required type={mode === "forgot" ? "email" : "password"} minLength={mode === "reset" ? 8 : undefined} value={v} onChange={e => setV(e.target.value)} /></Field>
        {err && <p role="alert" className="text-sm text-danger">{err}</p>}<Button variant="primary" type="submit" loading={busy} disabled={mode === "reset" && !token} className="w-full">{mode === "forgot" ? "Send reset link" : "Update password"}</Button></>}
    </form><p className="mt-4 text-center text-sm"><Link className="text-accent" href="/login">Back to log in</Link></p></div></div>);
}
export default function ForgotReset({ mode }: { mode: "forgot" | "reset" }) { return <Suspense><Inner mode={mode} /></Suspense>; }
