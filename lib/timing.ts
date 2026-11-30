import { qtype } from "./constants";
import type { BlueprintRow, Question } from "@/types";
/** AI-assisted heuristic estimate, in minutes, of the time a student needs for the attempted questions. Teacher may override. */
export function estimateMinutes(rows: BlueprintRow[], standard: string, questions?: Question[]): number {
  const n = parseInt(standard, 10); const f = isNaN(n) ? 1 : n <= 5 ? 1.35 : n <= 7 ? 1.2 : n <= 9 ? 1.05 : 1;
  let m = 0;
  for (const r of rows) {
    const qs = questions?.filter(q => q.rowId === r.id) ?? [];
    const avg = qs.length ? qs.reduce((s, q) => s + q.marks, 0) / qs.length : r.marksEach;
    const lenBoost = qs.length ? Math.min(1.3, Math.max(0.85, qs.reduce((s, q) => s + q.text.length, 0) / qs.length / 140)) : 1;
    m += r.attempt * avg * qtype(r.type).minutesPerMark * (qtype(r.type).objective ? 1 : lenBoost);
  }
  return Math.round(m * f * 1.1); // +10% reading/revision time
}
