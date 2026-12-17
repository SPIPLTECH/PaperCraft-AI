"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { CheckmarkCircle, ErrorCircle, Info as InfoIcon } from "./icons";
import { Loader2, X } from "lucide-react";
import { cx } from "@/lib/client";

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md"; loading?: boolean };
export function Button({ variant = "secondary", size = "md", loading, className, children, disabled, ...p }: BtnProps) {
  const v = {
    primary: "bg-brand text-white border-transparent hover:bg-brand-hover active:bg-brand-pressed",
    secondary: "bg-white text-ink border-stroke hover:bg-canvas hover:border-[#C7C7C7] active:bg-[#E0E0E0]",
    ghost: "border-transparent bg-transparent text-ink hover:bg-black/[.04] active:bg-black/[.08]",
    danger: "bg-white text-danger border-stroke hover:bg-[#FDF3F4] hover:border-[#EEACB2]",
  }[variant];
  return <button {...p} disabled={disabled || loading} className={cx("inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md border font-semibold transition-[background,border,box-shadow] duration-100 disabled:cursor-not-allowed disabled:border-line disabled:bg-canvas disabled:text-[#BDBDBD] [&_svg]:shrink-0", size === "sm" ? "h-7 px-2 text-xs" : "h-8 px-3 text-sm", v, className)}>{loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{children}</button>;
}
export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return <label className={cx("block", className)}><span className="mb-1 block text-[13px] font-semibold text-ink">{label}</span>{children}{hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}{error && <span className="mt-1 flex items-center gap-1 text-xs text-danger"><ErrorCircle className="h-3.5 w-3.5" />{error}</span>}</label>;
}
// Fluent input: hairline border, darker bottom stroke, brand underline on focus.
const ctl = "w-full rounded-md border border-stroke border-b-[#616161] bg-white px-2.5 text-sm text-ink transition-shadow placeholder:text-[#707070] hover:border-[#C7C7C7] hover:border-b-[#575757] focus:border-stroke focus:border-b-brand focus:shadow-[inset_0_-1px_0_#0F6CBD] focus:outline-none focus-visible:outline-none disabled:border-line disabled:bg-canvas disabled:text-[#BDBDBD]";
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(ctl, "h-8", p.className)} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(ctl, "h-8 cursor-pointer pr-7", p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(ctl, "py-1.5 min-h-[72px]", p.className)} />;
export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "ok" | "warn" | "danger" | "accent" }) {
  const t = { neutral: "bg-[#F0F0F0] text-slate2", ok: "bg-[#F1FAF1] text-ok", warn: "bg-[#FDF6F3] text-warn", danger: "bg-[#FDF3F4] text-danger", accent: "bg-brand-tint text-brand" }[tone];
  const dot = { neutral: "bg-[#8A8A8A]", ok: "bg-ok", warn: "bg-warn", danger: "bg-danger", accent: "bg-brand" }[tone];
  return <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize", t)}><span className={cx("h-1.5 w-1.5 rounded-full", dot)} />{children}</span>;
}
export const Card = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cx("rounded-lg bg-white shadow-card transition-shadow", className)}>{children}</div>;
export const Skeleton = ({ className }: { className?: string }) => <div className={cx("relative overflow-hidden rounded-md bg-[#EDEDED] after:absolute after:inset-0 after:animate-pulse after:bg-white/40", className)} />;
export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center gap-2 px-6 py-14 text-center"><div className="mb-1 flex h-16 w-16 items-center justify-center rounded-full bg-brand-tint text-brand">{icon}</div><div className="text-base font-semibold text-ink">{title}</div>{text && <p className="max-w-sm text-sm text-muted">{text}</p>}{action && <div className="mt-2">{action}</div>}</div>;
}
export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold tracking-[-.01em] text-ink">{title}</h1>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div><div className="flex flex-wrap items-center gap-2">{actions}</div></div>;
}
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => { if (!open) return; const h = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [open, onClose]);
  if (!open) return null;
  return <div className="fixed inset-0 z-50 flex animate-fade-in items-start justify-center overflow-y-auto bg-black/40 p-4 sm:p-10" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div role="dialog" aria-modal="true" aria-label={title} className={cx("w-full animate-pop-in rounded-lg bg-white shadow-xl sm:mt-[6vh]", wide ? "max-w-3xl" : "max-w-lg")}>
      <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-5"><h2 className="text-xl font-semibold text-ink">{title}</h2><button onClick={onClose} aria-label="Close" className="-mr-2 rounded-md p-1.5 text-slate2 hover:bg-black/[.05]"><X className="h-4 w-4" /></button></div>
      <div className="px-6 py-3">{children}</div>{footer && <div className="flex justify-end gap-2 px-6 pb-5 pt-3">{footer}</div>}
    </div></div>;
}
export function Confirm({ open, title, text, confirmLabel = "Confirm", danger, onConfirm, onClose }: { open: boolean; title: string; text: string; confirmLabel?: string; danger?: boolean; onConfirm: () => void | Promise<void>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  return <Modal open={open} onClose={onClose} title={title} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" className={danger ? "!bg-danger hover:!bg-[#A80000]" : undefined} loading={busy} onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); onClose(); } }}>{confirmLabel}</Button></>}><p className="text-sm text-slate2">{text}</p></Modal>;
}
type Toast = { id: number; msg: string; kind: "ok" | "error" | "info" };
const ToastCtx = createContext<(msg: string, kind?: Toast["kind"]) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: Toast["kind"] = "ok") => { const id = Date.now() + Math.random(); setList(l => [...l, { id, msg, kind }]); setTimeout(() => setList(l => l.filter(t => t.id !== id)), 5000); }, []);
  const close = (id: number) => setList(l => l.filter(t => t.id !== id));
  return <ToastCtx.Provider value={push}>{children}<div className="fixed bottom-4 right-4 z-[60] flex w-96 max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">{list.map(t => <div key={t.id} className="flex animate-slide-in items-start gap-3 rounded-lg bg-white p-3.5 text-sm shadow-lg">{t.kind === "ok" ? <CheckmarkCircle className="mt-px h-5 w-5 shrink-0 text-ok" /> : t.kind === "error" ? <ErrorCircle className="mt-px h-5 w-5 shrink-0 text-danger" /> : <InfoIcon className="mt-px h-5 w-5 shrink-0 text-brand" />}<span className="flex-1 font-semibold text-ink">{t.msg}</span><button onClick={() => close(t.id)} aria-label="Dismiss" className="-m-1 rounded p-1 text-muted hover:bg-black/[.05]"><X className="h-3.5 w-3.5" /></button></div>)}</div></ToastCtx.Provider>;
}
