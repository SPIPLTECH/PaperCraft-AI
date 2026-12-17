"use client";
import { useEffect, useState } from "react"; import { Gauge } from "lucide-react";
import { api, cx } from "@/lib/client";
export interface Quota { used: number; limit: number; remaining: number; resetsAt: string; unlimited: boolean }
export const fmtReset = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
/** Today's paper-generation allowance. Pass `quota` to show a value the caller already has; otherwise it loads its own. */
export default function QuotaNote({ quota, className }: { quota?: Quota | null; className?: string }) {
  const [own, setOwn] = useState<Quota | null>(null);
  useEffect(() => { if (quota === undefined) api("/api/usage/daily").then(d => setOwn(d.quota)).catch(() => {}); }, [quota]);
  const q = quota ?? own; if (!q || q.unlimited) return null;
  const out = q.remaining === 0;
  return (
    <div className={cx("flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-[13px]", out ? "border-[#EEACB2] bg-[#FDF3F4] text-danger" : q.remaining <= 1 ? "border-[#F4BFAB] bg-[#FDF6F3] text-warn" : "border-[#B4D6FA] bg-brand-tint text-ink", className)}>
      <Gauge className={cx("h-4 w-4 shrink-0", !out && q.remaining > 1 && "text-brand")} />
      {out ? <span>You have used all <b>{q.limit}</b> paper generations for today. You can generate again after midnight ({fmtReset(q.resetsAt)}).</span>
        : <span>Paper generations today: <b>{q.used}</b> of <b>{q.limit}</b> used · <b>{q.remaining}</b> left. Resets at midnight.</span>}
      <span className="ml-auto flex gap-0.5" aria-hidden>{Array.from({ length: q.limit }).map((_, i) => <span key={i} className={cx("h-1.5 w-5 rounded-full", i < q.used ? (out ? "bg-danger" : "bg-brand") : "bg-black/10")} />)}</span>
    </div>);
}
