"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import { cx } from "@/lib/client";

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md"; loading?: boolean };
export function Button({ variant = "secondary", size = "md", loading, className, children, disabled, ...p }: BtnProps) {
  const v = { primary: "bg-navy text-white hover:bg-[#10203a] border-navy", secondary: "bg-white text-ink border-line hover:bg-canvas", ghost: "border-transparent text-slate2 hover:bg-canvas", danger: "bg-white text-danger border-line hover:bg-red-50" }[variant];
  return <button {...p} disabled={disabled || loading} className={cx("inline-flex items-center justify-center gap-1.5 rounded-md border font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed", size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-sm", v, className)}>{loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{children}</button>;
}
export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return <label className={cx("block", className)}><span className="mb-1 block text-xs font-medium text-slate2">{label}</span>{children}{hint && !error && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}{error && <span className="mt-1 block text-[11px] text-danger">{error}</span>}</label>;
}
const ctl = "w-full rounded-md border border-line bg-white px-2.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent disabled:bg-canvas";
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(ctl, "h-9", p.className)} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(ctl, "h-9 pr-6", p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(ctl, "py-2 min-h-[72px]", p.className)} />;
export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "ok" | "warn" | "danger" | "accent" }) {
  const t = { neutral: "bg-canvas text-slate2 border-line", ok: "bg-green-50 text-ok border-green-200", warn: "bg-amber-50 text-warn border-amber-200", danger: "bg-red-50 text-danger border-red-200", accent: "bg-blue-50 text-accent border-blue-200" }[tone];
  return <span className={cx("inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium", t)}>{children}</span>;
}
export const Card = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cx("rounded-lg border border-line bg-white shadow-card", className)}>{children}</div>;
export const Skeleton = ({ className }: { className?: string }) => <div className={cx("animate-pulse rounded bg-line/70", className)} />;
export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center gap-2 px-6 py-14 text-center"><div className="text-muted">{icon}</div><div className="text-sm font-semibold text-ink">{title}</div>{text && <p className="max-w-sm text-sm text-muted">{text}</p>}{action}</div>;
}
export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-xl font-semibold text-navy">{title}</h1>{sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}</div><div className="flex items-center gap-2">{actions}</div></div>;
}
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => { if (!open) return; const h = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [open, onClose]);
  if (!open) return null;
  return <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/40 p-4 sm:p-10" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div role="dialog" aria-modal="true" aria-label={title} className={cx("w-full rounded-lg border border-line bg-white shadow-xl", wide ? "max-w-3xl" : "max-w-lg")}>
      <div className="flex items-center justify-between border-b border-line px-5 py-3"><h2 className="text-sm font-semibold text-navy">{title}</h2><button onClick={onClose} aria-label="Close" className="rounded p-1 text-muted hover:bg-canvas"><X className="h-4 w-4" /></button></div>
      <div className="px-5 py-4">{children}</div>{footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
    </div></div>;
}
export function Confirm({ open, title, text, confirmLabel = "Confirm", danger, onConfirm, onClose }: { open: boolean; title: string; text: string; confirmLabel?: string; danger?: boolean; onConfirm: () => void | Promise<void>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  return <Modal open={open} onClose={onClose} title={title} footer={<><Button onClick={onClose}>Cancel</Button><Button variant={danger ? "danger" : "primary"} loading={busy} onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); onClose(); } }}>{confirmLabel}</Button></>}><p className="text-sm text-slate2">{text}</p></Modal>;
}
type Toast = { id: number; msg: string; kind: "ok" | "error" | "info" };
const ToastCtx = createContext<(msg: string, kind?: Toast["kind"]) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: Toast["kind"] = "ok") => { const id = Date.now() + Math.random(); setList(l => [...l, { id, msg, kind }]); setTimeout(() => setList(l => l.filter(t => t.id !== id)), 5000); }, []);
  return <ToastCtx.Provider value={push}>{children}<div className="fixed bottom-4 right-4 z-[60] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">{list.map(t => <div key={t.id} className="flex items-start gap-2 rounded-md border border-line bg-white p-3 text-sm shadow-lg">{t.kind === "ok" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ok" /> : t.kind === "error" ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" /> : <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />}<span className="text-ink">{t.msg}</span></div>)}</div></ToastCtx.Provider>;
}
