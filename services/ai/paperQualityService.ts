import { z } from "zod";
import { ai } from "./index";
import { SYSTEM_TEACHER, reviewPrompt, blueprintPrompt } from "./prompts";
import { checkBlueprint, defaultBlueprint } from "@/lib/blueprint";
import type { Issue, Question, BlueprintRow } from "@/types";
import type { Lang } from "@/lib/constants";

const Rev = z.object({ issues: z.array(z.object({ questionId: z.string(), code: z.enum(["AMBIGUOUS", "MULTIPLE_CORRECT", "LANGUAGE", "LEAKS_ANSWER", "FACT"]), message: z.string() })) });
/** AI-assisted academic review. Advisory only; never edits questions. */
export async function reviewQuestions(userId: string, board: string, language: Lang, qs: Question[]): Promise<Issue[]> {
  const items = qs.map((q, i) => ({ questionId: q._id, no: i + 1, type: q.type, text: q.text, options: q.options, answer: q.answer }));
  const out = await ai(userId, "paper_review", { system: SYSTEM_TEACHER(board), prompt: reviewPrompt(items, language), schema: Rev, timeoutMs: 120_000 });
  const ids = new Set(qs.map(q => q._id));
  return out.issues.filter(i => ids.has(i.questionId)).map(i => ({ level: "warning" as const, code: `AI_${i.code}`, message: `AI review: ${i.message}`, questionId: i.questionId }));
}
const BP = z.object({ rows: z.array(z.object({ type: z.string(), count: z.coerce.number(), attempt: z.coerce.number(), marksEach: z.coerce.number() })) });
export async function suggestBlueprint(userId: string, o: { maxMarks: number; durationMin: number; standard: string; subject: string; chapters: string[]; board: string }): Promise<{ rows: BlueprintRow[]; source: "ai" | "default" }> {
  try {
    const out = await ai(userId, "blueprint_suggestion", { system: SYSTEM_TEACHER(o.board), prompt: blueprintPrompt(o), schema: BP });
    const rows = out.rows.map((r, i) => ({ id: `r${i + 1}`, ...r }));
    if (checkBlueprint(rows, o.maxMarks).valid) return { rows, source: "ai" };
  } catch { /* fall through to deterministic default */ }
  return { rows: defaultBlueprint(o.maxMarks), source: "default" };
}

import { templatePrompt } from "./prompts"; import { QTYPES } from "@/lib/constants";
const TS = z.object({ instructions: z.array(z.string()).nullish().transform(v => v ?? []), rows: z.array(z.object({ heading: z.string().nullish(), type: z.string(), count: z.coerce.number(), attempt: z.coerce.number().nullish(), marksEach: z.coerce.number() })).nullish().transform(v => v ?? []) });
export async function analyzeSample(userId: string, text: string) {
  const o = await ai(userId, "template_analysis", { system: SYSTEM_TEACHER("school"), prompt: templatePrompt(text), schema: TS, timeoutMs: 120_000 });
  return { instructions: o.instructions.map(s => s.trim()).filter(Boolean).slice(0, 15), rows: o.rows.slice(0, 20).map((r, i) => { const known = QTYPES.some(t => t.value === r.type); return { id: `r${i + 1}`, type: known ? r.type : "CUSTOM", label: known ? undefined : r.heading ?? undefined, count: Math.max(0, Math.floor(r.count)), attempt: Math.min(Math.max(0, Math.floor(r.attempt ?? r.count)), Math.floor(r.count)), marksEach: r.marksEach } as BlueprintRow; }).filter(r => r.count > 0 && r.marksEach > 0) };
}
