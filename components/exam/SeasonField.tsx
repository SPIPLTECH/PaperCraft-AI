"use client";
import { useState } from "react";
import { SEASONS } from "@/lib/constants"; import { Field, Input, Select } from "@/components/ui";
/** Examination season: a preset (Summer, Winter…) or a custom name typed in the box below the list. Printed on the paper header. */
export default function SeasonField({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  const [custom, setCustom] = useState(!!value && !SEASONS.includes(value));
  return (
    <Field label="Examination season" className={className}>
      <div className="space-y-2">
        <Select aria-label="Examination season" value={custom ? "__custom" : value} onChange={e => { const v = e.target.value; if (v === "__custom") { setCustom(true); onChange(SEASONS.includes(value) ? "" : value); } else { setCustom(false); onChange(v); } }}>
          <option value="">None</option>{SEASONS.map(s => <option key={s} value={s}>{s}</option>)}<option value="__custom">Custom name…</option>
        </Select>
        {custom && <Input autoFocus aria-label="Custom season name" value={value} maxLength={60} onChange={e => onChange(e.target.value)} placeholder="Type the season, e.g. Prelim, Mid-term" />}
      </div>
    </Field>);
}
