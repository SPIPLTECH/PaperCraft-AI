"use client";
import Link from "next/link"; import { useRouter, useSearchParams } from "next/navigation"; import { Suspense, useState } from "react"; import { GraduationCap } from "lucide-react";
import { api } from "@/lib/client"; import { Button, Field, Input } from "./ui";
function Form({ mode }: { mode: "login" | "register" }) {
  const r = useRouter(); const next = useSearchParams().get("next") || "/dashboard"; const [f, setF] = useState({ name: "", email: "", password: "" }); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(""); try { await api(`/api/auth/${mode}`, { body: f }); r.push(next.startsWith("/") ? next : "/dashboard"); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); } };
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4"><div className="w-full max-w-sm">
      <div className="mb-6 flex items-center gap-2"><div className="rounded-md bg-navy p-2"><GraduationCap className="h-5 w-5 text-white" /></div><div><div className="text-base font-semibold text-navy">PaperCraft AI</div><div className="text-xs text-muted">Teacher&apos;s Assessment Studio</div></div></div>
      <form onSubmit={submit} className="space-y-4 rounded-lg border border-line bg-white p-6 shadow-card">
        <h1 className="text-lg font-semibold text-navy">{mode === "login" ? "Log in" : "Create your account"}</h1>
        {mode === "register" && <Field label="Full name"><Input required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} autoComplete="name" /></Field>}
        <Field label="Email"><Input type="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} autoComplete="email" /></Field>
        <Field label="Password" hint={mode === "register" ? "At least 8 characters" : undefined}><Input type="password" required minLength={mode === "register" ? 8 : 1} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} autoComplete={mode === "login" ? "current-password" : "new-password"} /></Field>
        {mode === "login" && <div className="-mt-2 text-right text-xs"><Link className="text-accent" href="/forgot-password">Forgot password?</Link></div>}
        {err && <p role="alert" className="text-sm text-danger">{err}</p>}
        <Button variant="primary" type="submit" loading={busy} className="w-full">{mode === "login" ? "Log in" : "Create account"}</Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">{mode === "login" ? <>New here? <Link className="text-accent" href="/register">Create an account</Link></> : <>Already registered? <Link className="text-accent" href="/login">Log in</Link></>}</p>
    </div></div>);
}
export default function AuthForm({ mode }: { mode: "login" | "register" }) { return <Suspense><Form mode={mode} /></Suspense>; }
