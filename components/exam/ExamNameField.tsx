"use client";
import { useEffect, useState } from "react";
import { EXAM_NAMES } from "@/lib/constants"; import { Field, Input, Select } from "@/components/ui";
/** Examination name: a common preset (Unit Test 1, Annual Examination…) or a custom name typed in the box below the list. */
export default function ExamNameField({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  const [custom, setCustom] = useState(!!value && !EXAM_NAMES.includes(value));
  useEffect(() => { if (value && !EXAM_NAMES.includes(value)) setCustom(true); }, [value]);
  return (
    <Field label="Examination name" className={className}>
      <div className="space-y-2">
        <Select aria-label="Examination name" value={custom ? "__custom" : value} onChange={e => { const v = e.target.value; if (v === "__custom") { setCustom(true); onChange(EXAM_NAMES.includes(value) ? "" : value); } else { setCustom(false); onChange(v); } }}>
          <option value="">Select…</option>{EXAM_NAMES.map(n => <option key={n} value={n}>{n}</option>)}<option value="__custom">Custom name…</option>
        </Select>
        {custom && <Input autoFocus aria-label="Custom examination name" value={value} maxLength={150} onChange={e => onChange(e.target.value)} placeholder="Type the name to print on the paper" />}
      </div>
    </Field>);
}
