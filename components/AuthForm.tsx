"use client";
import Link from "next/link"; import { useRouter, useSearchParams } from "next/navigation"; import { Suspense, useState } from "react"; import { GraduationCap } from "lucide-react";
import { api, cx } from "@/lib/client"; import { Button, Field, Input, Textarea } from "./ui";
const blankSchool = { name: "", address: "", principalName: "", principalDesignation: "Principal", contactNo: "", email: "" };
function Form({ mode }: { mode: "login" | "register" }) {
  const r = useRouter(); const next = useSearchParams().get("next") || "/dashboard"; const [f, setF] = useState({ name: "", email: "", password: "" }); const [sc, setSc] = useState(blankSchool); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const reg = mode === "register"; const ss = (k: keyof typeof blankSchool, v: string) => setSc(p => ({ ...p, [k]: v }));
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(""); try { await api(`/api/auth/${mode}`, { body: reg ? { ...f, school: sc } : f }); r.push(reg ? "/exams/new" : next.startsWith("/") ? next : "/dashboard"); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); } };
  const head = "border-b border-line pb-1.5 text-xs font-semibold uppercase tracking-wide text-muted";
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4"><div className={cx("w-full", reg ? "max-w-2xl" : "max-w-sm")}>
      <div className="mb-6 flex items-center gap-2"><div className="rounded-md bg-navy p-2"><GraduationCap className="h-5 w-5 text-white" /></div><div><div className="text-base font-semibold text-navy">PaperCraft AI</div><div className="text-xs text-muted">Teacher&apos;s Assessment Studio</div></div></div>
      <form onSubmit={submit} className="space-y-4 rounded-lg border border-line bg-white p-6 shadow-card">
        <h1 className="text-lg font-semibold text-navy">{reg ? "Create your teacher account" : "Log in"}</h1>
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
            <Field label="Your email (used to log in)"><Input type="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} autoComplete="email" /></Field>
            <Field label="Password" hint="At least 8 characters"><Input type="password" required minLength={8} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} autoComplete="new-password" /></Field>
          </div>
          <p className="text-[11px] text-muted">The school details appear on the header of every question paper. You can add a logo and change them later under School Profiles.</p>
        </> : <>
          <Field label="Email"><Input type="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} autoComplete="email" /></Field>
          <Field label="Password"><Input type="password" required value={f.password} onChange={e => setF({ ...f, password: e.target.value })} autoComplete="current-password" /></Field>
          <div className="-mt-2 text-right text-xs"><Link className="text-accent" href="/forgot-password">Forgot password?</Link></div>
        </>}
        {err && <p role="alert" className="text-sm text-danger">{err}</p>}
        <Button variant="primary" type="submit" loading={busy} className="w-full">{reg ? "Create account" : "Log in"}</Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">{reg ? <>Already registered? <Link className="text-accent" href="/login">Log in</Link></> : <>New here? <Link className="text-accent" href="/register">Create an account</Link></>}</p>
    </div></div>);
}
export default function AuthForm({ mode }: { mode: "login" | "register" }) { return <Suspense><Form mode={mode} /></Suspense>; }
