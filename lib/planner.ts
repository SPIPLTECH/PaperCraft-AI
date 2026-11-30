import type { BlueprintRow } from "@/types";
import { distributeMarks } from "./blueprint";
import type { Bloom, Difficulty } from "./constants";
export interface Slot { rowId: string; type: string; marks: number; chapter: string; difficulty: Difficulty; bloom?: Bloom }
interface Unit { rowIdx: number; size: number; marks: number }

/** Assigns every offered question a chapter and difficulty so that chapter weightage and difficulty (by marks) are met as closely as possible. */
export function planSlots(rows: BlueprintRow[], chapters: { name: string; marks: number }[], shares: Record<Difficulty, number>, bloomShares?: Record<Bloom, number>): Slot[][] {
  const units: Unit[] = [];
  rows.forEach((r, rowIdx) => {
    if (r.orAlternatives) for (let i = 0; i < r.count; i += 2) units.push({ rowIdx, size: 2, marks: r.marksEach });
    else for (let i = 0; i < r.count; i++) units.push({ rowIdx, size: 1, marks: r.marksEach });
  });
  const offered = units.reduce((s, u) => s + u.size * u.marks, 0);
  const attempt = rows.reduce((s, r) => s + r.attempt * r.marksEach, 0) || 1;
  const chTarget = chapters.map(c => (c.marks * offered) / attempt), chGot = chapters.map(() => 0);
  const dTarget = distributeMarks(offered, shares) as Record<Difficulty, number>;
  const dGot: Record<Difficulty, number> = { Easy: 0, Moderate: 0, Challenging: 0 };
  const bTarget = bloomShares ? distributeMarks(offered, bloomShares) : null; const bGot = {} as Record<Bloom, number>;
  const order = units.map((u, i) => ({ u, i })).sort((a, b) => b.u.marks * b.u.size - a.u.marks * a.u.size || a.i - b.i);
  const result: { chapter: string; difficulty: Difficulty; bloom?: Bloom }[] = new Array(units.length);
  for (const { u, i } of order) {
    const w = u.size * u.marks;
    let ci = -1;
    if (chapters.length) { let best = -Infinity; chTarget.forEach((t, k) => { const def = t - chGot[k]; if (def > best) { best = def; ci = k; } }); chGot[ci] += w; }
    let diff: Difficulty = "Moderate", best = -Infinity;
    (Object.keys(dTarget) as Difficulty[]).forEach(d => { const def = dTarget[d] - dGot[d]; if (def > best) { best = def; diff = d; } });
    dGot[diff] += w;
    let bloom: Bloom | undefined;
    if (bTarget) { let bb = -Infinity; (Object.keys(bTarget) as Bloom[]).forEach(k => { const def = bTarget[k] - (bGot[k] ?? 0); if (def > bb) { bb = def; bloom = k; } }); bGot[bloom!] = (bGot[bloom!] ?? 0) + w; }
    result[i] = { chapter: ci >= 0 ? chapters[ci].name : "", difficulty: diff, bloom };
  }
  const out: Slot[][] = rows.map(() => []);
  units.forEach((u, i) => { const r = rows[u.rowIdx]; for (let k = 0; k < u.size; k++) out[u.rowIdx].push({ rowId: r.id, type: r.type, marks: r.marksEach, ...result[i] }); });
  const chIdx = (n: string) => chapters.findIndex(c => c.name === n);
  out.forEach((slots, ri) => { if (!rows[ri].orAlternatives) slots.sort((a, b) => chIdx(a.chapter) - chIdx(b.chapter)); });
  return out;
}
