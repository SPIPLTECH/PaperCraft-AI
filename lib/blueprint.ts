import type { BlueprintRow } from "@/types";
import type { Difficulty } from "./constants";
export type { BlueprintRow };
export interface Totals { questions: number; attemptQuestions: number; marksOffered: number; marksAttempt: number }

export function rowErrors(r: BlueprintRow): string[] {
  const e: string[] = [];
  if (!Number.isInteger(r.count) || r.count < 0) e.push("Quantity must be a whole number ≥ 0");
  if (!Number.isInteger(r.attempt) || r.attempt < 0) e.push("Attempt must be a whole number ≥ 0");
  if (r.attempt > r.count) e.push("Attempt cannot exceed quantity");
  if (!(r.marksEach > 0)) e.push("Marks per question must be greater than 0");
  if (r.orAlternatives) {
    if (r.count % 2 !== 0) e.push("OR alternatives need an even number of questions");
    else if (r.attempt !== r.count / 2) e.push("OR alternatives: attempt must be half of quantity");
  }
  return e;
}
export function totals(rows: BlueprintRow[]): Totals {
  return rows.reduce<Totals>((t, r) => ({
    questions: t.questions + r.count, attemptQuestions: t.attemptQuestions + r.attempt,
    marksOffered: t.marksOffered + r.count * r.marksEach, marksAttempt: t.marksAttempt + r.attempt * r.marksEach,
  }), { questions: 0, attemptQuestions: 0, marksOffered: 0, marksAttempt: 0 });
}
export function checkBlueprint(rows: BlueprintRow[], maxMarks: number, passingMarks?: number) {
  const errors: string[] = [];
  if (!(maxMarks > 0)) errors.push("Maximum marks must be greater than 0");
  if (passingMarks !== undefined && passingMarks > maxMarks) errors.push("Passing marks cannot exceed maximum marks");
  if (!rows.length) errors.push("Add at least one question type");
  rows.forEach(r => rowErrors(r).forEach(m => errors.push(`${r.label || r.type}: ${m}`)));
  const t = totals(rows);
  if (rows.length && t.marksAttempt !== maxMarks) errors.push(`Marks to attempt (${t.marksAttempt}) must equal maximum marks (${maxMarks})`);
  return { valid: errors.length === 0, errors, totals: t };
}
/** Largest-remainder split of total marks by percentage share (integer marks). */
export function distributeMarks<K extends string>(total: number, shares: Record<K, number>): Record<K, number> {
  const keys = Object.keys(shares) as K[];
  const sum = keys.reduce((s, k) => s + shares[k], 0) || 1;
  const raw = keys.map(k => ({ k, v: (total * shares[k]) / sum }));
  const out = {} as Record<K, number>;
  raw.forEach(r => (out[r.k] = Math.floor(r.v)));
  let left = total - keys.reduce((s, k) => s + out[k], 0);
  raw.sort((a, b) => (b.v - Math.floor(b.v)) - (a.v - Math.floor(a.v)));
  for (const r of raw) { if (left-- > 0) out[r.k]++; }
  return out;
}
export function autoWeightage(names: string[], total: number) {
  if (!names.length) return [];
  const base = Math.floor(total / names.length), extra = total % names.length;
  return names.map((name, i) => ({ name, marks: base + (i < extra ? 1 : 0) }));
}
export function checkWeightage(ch: { marks: number }[], maxMarks: number): string[] {
  const s = ch.reduce((a, c) => a + c.marks, 0);
  return s === maxMarks ? [] : [`Chapter marks total ${s}, expected ${maxMarks}`];
}
export function difficultyDeviation(actual: Record<Difficulty, number>, target: Record<Difficulty, number>) {
  return (Object.keys(target) as Difficulty[]).filter(k => actual[k] !== target[k]).map(k => `${k}: target ${target[k]} marks, actual ${actual[k]}`);
}
/** Deterministic default blueprint for any maximum marks (used as Quick-mode fallback and starting point). */
export function defaultBlueprint(maxMarks: number): BlueprintRow[] {
  const mk = (id: string, type: string, count: number, attempt: number, marksEach: number): BlueprintRow => ({ id, type, count, attempt, marksEach });
  const a = Math.max(1, Math.min(Math.round((maxMarks / 40) * 5), Math.floor(maxMarks / 8)));
  const R = maxMarks - 4 * a; let s = 0, d = 0, extra = 0;
  if (R >= 4) { s = Math.floor((R * 0.5) / 2); d = Math.floor((R - 2 * s) / 5); }
  let L = R - 2 * s - 5 * d; s += Math.floor(L / 2); extra = L % 2;
  const rows = [mk("r1", "MCQ", a, a, 1), mk("r2", "FILL", a, a, 1), mk("r3", "TF", a, a, 1), mk("r4", "ONE_LINE", a + extra, a + extra, 1)];
  if (s > 0) rows.push(mk("r5", "SHORT", s + 1, s, 2));
  if (d > 0) rows.push(mk("r6", "DESCRIPTIVE", d + 1, d, 5));
  return rows;
}
