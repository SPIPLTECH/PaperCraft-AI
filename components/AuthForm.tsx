"use client";
import Link from "next/link"; import { useRouter, useSearchParams } from "next/navigation"; import { Suspense, useState } from "react"; import { Logo } from "./icons";
import { api, cx } from "@/lib/client"; import { Button, Field, Input, Textarea } from "./ui";
const blankSchool = { name: "", address: "", principalName: "", principalDesignation: "Principal", contactNo: "", email: "" };
function Form({ mode }: { mode: "login" | "register" }) {
  const r = useRouter(); const next = useSearchParams().get("next") || "/dashboard"; const [f, setF] = useState({ name: "", email: "", password: "" }); const [sc, setSc] = useState(blankSchool); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [confirm, setConfirm] = useState("");
  const reg = mode === "register"; const ss = (k: keyof typeof blankSchool, v: string) => setSc(p => ({ ...p, [k]: v }));
  const mismatch = reg && confirm.length > 0 && confirm !== f.password;
  const submit = async (e: React.FormEvent) => { e.preventDefault(); if (reg && confirm !== f.password) { setErr("Password and Confirm password do not match."); return; } setBusy(true); setErr(""); try { await api(`/api/auth/${mode}`, { body: reg ? { ...f, school: sc } : f }); r.push(reg ? "/exams/new" : next.startsWith("/") ? next : "/dashboard"); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); } };
  const head = "flex items-center gap-2 text-sm font-semibold text-brand after:h-px after:flex-1 after:bg-line";
  return (
    <div className="auth-bg flex min-h-screen flex-col items-center justify-center px-4 py-10"><div className={cx("w-full animate-pop-in", reg ? "max-w-2xl" : "max-w-[440px]")}>
      <form onSubmit={submit} className="space-y-4 rounded-lg bg-white p-8 shadow-xl sm:p-11">
        <div className="flex items-center gap-2"><Logo className="h-7 w-7" /><span className="text-[15px] font-semibold text-slate2">PaperCraft AI</span></div>
        <div><h1 className="text-2xl font-semibold text-ink">{reg ? "Create your teacher account" : "Sign in"}</h1><p className="mt-1 text-sm text-muted">{reg ? "Set up your school and your login in one step." : "to continue to Teacher’s Assessment Studio"}</p></div>
        {reg ? <>
          <h2 className={head}>School details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name of the school" className="sm:col-span-2"><Input required minLength={2} value={sc.name} onChange={e => ss("name", e.target.value)} autoComplete="organization" /></Field>
            <Field label="Address of the school" className="sm:col-span-2"><Textarea required minLength={5} className="min-h-[56px]" value={sc.address} onChange={e => ss("address", e.target.value)} autoComplete="street-address" /></Field>
            <Field label="Principal / authorised person name"><Input required minLength={2} value={sc.principalName} onChange={e => ss("principalName", e.target.value)} /></Field>
            <Field label="Designation"><Input required minLength={2} value={sc.principalDesignation} onChange={e => ss("principalDesignation", e.target.value)} placeholder="Principal, Head Master…" /></Field>
            <Field label="Contact number"><Input required type="tel" inputMode="tel" pattern="\+?[0-9][0-9 \-]{8,15}[0-9]" title="10-digit mobile or landline number" value={sc.contactNo} onChange={e => ss("contactNo", e.target.value)} autoComplete="tel" placeholder="98XXXXXXXX" /></Field>
            <Field label="School email ID"><Input required type="email" value={sc.email} onChange={e => ss("email", e.target.value)} placeholder="office@school.edu.in" /></Field>
          </div>
          <h2 className={cx(head, "pt-2")}>Your login</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Your full name (teacher)" className="sm:col-span-2"><Input required minLength={2} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} autoComplete="name" /></Field>
            <Field label="Your email (used to log in)" className="sm:col-span-2"><Input type="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} autoComplete="email" /></Field>
            <Field label="Password" hint="At least 8 characters"><Input type="password" required minLength={8} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} autoComplete="new-password" /></Field>
            <Field label="Confirm password" error={mismatch ? "Passwords do not match" : undefined}><Input type="password" required minLength={8} value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" aria-invalid={mismatch || undefined} /></Field>
          </div>
        </> : <>
          <Field label="Email"><Input type="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} autoComplete="email" /></Field>
          <Field label="Password"><Input type="password" required value={f.password} onChange={e => setF({ ...f, password: e.target.value })} autoComplete="current-password" /></Field>
          <div className="-mt-1 text-[13px]"><Link className="text-brand hover:underline" href="/forgot-password">Forgot password?</Link></div>
        </>}
        {err && <p role="alert" className="rounded-md bg-[#FDF3F4] px-3 py-2 text-sm text-danger">{err}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <p className="text-[13px] text-slate2">{reg ? <>Already registered? <Link className="text-brand hover:underline" href="/login">Sign in</Link></> : <>No account? <Link className="text-brand hover:underline" href="/register">Create one!</Link></>}</p>
          <Button variant="primary" type="submit" loading={busy} className="min-w-[108px]">{reg ? "Create account" : "Sign in"}</Button>
        </div>
      </form>
    </div></div>);
}
export default function AuthForm({ mode }: { mode: "login" | "register" }) { return <Suspense><Form mode={mode} /></Suspense>; }
