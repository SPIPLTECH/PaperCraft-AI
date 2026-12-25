"use client";
import Link from "next/link"; import { useRouter, useSearchParams } from "next/navigation"; import { Suspense, useEffect, useState } from "react"; import { Logo } from "./icons";
import { api } from "@/lib/client"; import { Button, Field, Input } from "./ui";

/** Forgot password: step 1 sends a 6-digit code to the email, step 2 checks the code and sets the new password. */
function Inner() {
  const r = useRouter(); const [step, setStep] = useState<"email" | "otp" | "done">("email");
  const [email, setEmail] = useState(useSearchParams().get("email") ?? ""); const [otp, setOtp] = useState(""); const [pw, setPw] = useState(""); const [pw2, setPw2] = useState("");
  const [info, setInfo] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [wait, setWait] = useState(0); const [dev, setDev] = useState("");
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(w => w - 1), 1000); return () => clearTimeout(t); }, [wait]);
  const mismatch = pw2.length > 0 && pw !== pw2;

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault(); setBusy(true); setErr("");
    try { const d = await api("/api/auth/forgot", { body: { email } }); setInfo(d.message); setDev(d.devOtp ?? ""); setStep("otp"); setOtp(""); setWait(30); }
    catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  const reset = async (e: React.FormEvent) => {
    e.preventDefault(); if (pw !== pw2) { setErr("Password and Confirm password do not match."); return; }
    setBusy(true); setErr("");
    try { await api("/api/auth/reset", { body: { email, otp, password: pw } }); setStep("done"); }
    catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };

  return (<div className="auth-bg flex min-h-screen items-center justify-center p-4"><div className="w-full max-w-[440px] animate-pop-in">
    <form onSubmit={step === "email" ? send : step === "otp" ? reset : e => { e.preventDefault(); r.push("/login"); }} className="space-y-4 rounded-lg bg-white p-8 shadow-xl sm:p-11">
      <div className="flex items-center gap-2"><Logo className="h-7 w-7" /><span className="text-[15px] font-semibold text-slate2">PaperCraft AI</span></div>
      <div>
        <h1 className="text-2xl font-semibold text-ink">{step === "email" ? "Reset your password" : step === "otp" ? "Enter the code" : "Password updated"}</h1>
        <p className="mt-1 text-sm text-muted">{step === "email" ? "We’ll email you a 6-digit code to reset your password." : step === "otp" ? <>Code sent to <b className="font-semibold text-slate2">{email}</b>. <button type="button" className="text-brand hover:underline" onClick={() => { setStep("email"); setErr(""); }}>Change</button></> : "You can sign in with your new password now."}</p>
      </div>

      {step === "email" && <Field label="Email"><Input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} autoFocus /></Field>}

      {step === "otp" && <>
        {info && <p className="rounded-md bg-[#F1FAF1] px-3 py-2 text-sm text-ok">{info}</p>}
        {dev && <p className="rounded bg-canvas p-2 text-xs text-slate2">Development mode (email not configured). Your code: <b className="font-mono">{dev}</b></p>}
        <Field label="6-digit code"><Input required inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} title="Enter the 6-digit code" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} className="text-center font-mono text-lg tracking-[0.5em]" autoFocus /></Field>
        <div className="-mt-2 text-[13px] text-muted">Didn’t get it? {wait > 0 ? <span>Resend in {wait}s</span> : <button type="button" className="text-brand hover:underline" disabled={busy} onClick={() => send()}>Resend OTP</button>}</div>
        <Field label="New password" hint="At least 8 characters"><Input required type="password" minLength={8} autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></Field>
        <Field label="Confirm new password" error={mismatch ? "Passwords do not match" : undefined}><Input required type="password" minLength={8} autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} aria-invalid={mismatch || undefined} /></Field>
      </>}

      {step === "done" && <p className="rounded-md bg-[#F1FAF1] px-3 py-2 text-sm text-ok">Your password has been changed.</p>}

      {err && <p role="alert" className="rounded-md bg-[#FDF3F4] px-3 py-2 text-sm text-danger">{err}</p>}
      <div className="flex items-center justify-between gap-3 pt-2">
        <Link className="text-[13px] text-brand hover:underline" href="/login">Back to sign in</Link>
        <Button variant="primary" type="submit" loading={busy} disabled={step === "otp" && (otp.length !== 6 || mismatch)} className="min-w-[120px]">{step === "email" ? "Send OTP" : step === "otp" ? "Reset password" : "Sign in"}</Button>
      </div>
    </form></div></div>);
}
export default function ForgotReset(_: { mode?: "forgot" | "reset" }) { return <Suspense><Inner /></Suspense>; }
