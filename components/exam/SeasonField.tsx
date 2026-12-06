"use client";
import { useState } from "react";
import { SEASONS } from "@/lib/constants"; import { Field, Input, Select } from "@/components/ui";
/** Examination season: a preset (Summer, Winter…) or a custom name typed by the teacher. Printed on the paper header. */
export default function SeasonField({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  const [custom, setCustom] = useState(!!value && !SEASONS.includes(value));
  return (
    <Field label="Examination season" className={className} hint={custom ? "Type the name to print, e.g. Prelim, Mid-term" : undefined}>
      <div className="flex gap-2">
        <Select value={custom ? "__custom" : value} onChange={e => { const v = e.target.value; if (v === "__custom") { setCustom(true); onChange(SEASONS.includes(value) ? "" : value); } else { setCustom(false); onChange(v); } }} className={custom ? "w-36 shrink-0" : undefined}>
          <option value="">None</option>{SEASONS.map(s => <option key={s} value={s}>{s}</option>)}<option value="__custom">Custom name…</option>
        </Select>
        {custom && <Input autoFocus value={value} maxLength={60} onChange={e => onChange(e.target.value)} placeholder="Custom season name" />}
      </div>
    </Field>);
}
