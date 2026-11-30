import { z } from "zod";
import { ai } from "./index";
import { SYSTEM_TEACHER, questionPrompt, answerPrompt, type SlotP } from "./prompts";
import { retrieve, type Hit } from "@/services/document/retrieve";
import { BLOOMS, qtype, type Lang } from "@/lib/constants";
import type { Slot } from "@/lib/planner";

export interface Draft { rowId: string; type: string; text: string; options: string[]; pairs: { left: string; right: string }[]; answer: string; altAnswers: string[]; explanation: string; marking: { step: string; marks: number }[]; marks: number; difficulty: string; bloom: string; chapter: string; topic: string; sourceRef: { document: string; page?: number } | null }
export interface GenCtx { userId: string; standard: string; subject: string; board: string; language: Lang; source: { _id: string; title: string; hasText: boolean } | null; topicsByChapter: Record<string, string[]>; outcomesByChapter?: Record<string, string[]>; competency?: boolean }

const GenQ = z.object({
  slot: z.coerce.number(), question: z.string().min(2), options: z.array(z.string()).nullish(), pairs: z.array(z.object({ left: z.string(), right: z.string() })).nullish(),
  answer: z.union([z.string(), z.number()]).transform(String).default(""), altAnswers: z.array(z.string()).nullish(), explanation: z.string().nullish(),
  marking: z.array(z.object({ step: z.string(), marks: z.coerce.number() })).nullish(), topic: z.string().nullish(), bloom: z.string().nullish(), sourceChunk: z.number().nullish(),
});
const GenOut = z.object({ questions: z.array(GenQ) });
type G = z.infer<typeof GenQ>;

function normalize(slot: Slot, g: G, hits: Map<number, Hit>, ctx: GenCtx): Draft {
  const t = qtype(slot.type); const options = (g.options ?? []).map(o => o.trim()).filter(Boolean); let answer = g.answer.trim();
  if (t.options) {
    if (options.length < 3) throw new Error("options missing");
    const m = /^\(?([A-Da-d])[).]?$/.exec(answer); if (m) answer = options[m[1].toUpperCase().charCodeAt(0) - 65] ?? answer;
    const hit = options.find(o => o.toLowerCase() === answer.toLowerCase()); if (!hit) throw new Error("answer not in options"); answer = hit;
  }
  const pairs = (g.pairs ?? []).filter(p => p.left && p.right);
  if (slot.type === "MATCH" && pairs.length < 3) throw new Error("pairs missing");
  if (!answer && slot.type !== "MATCH") throw new Error("answer missing");
  let marking = (g.marking ?? []).filter(m => m.marks > 0);
  if (t.objective || slot.marks < 2) marking = [];
  else if (marking.length) { const sum = marking.reduce((s, m) => s + m.marks, 0); if (Math.abs(sum - slot.marks) > 1e-6) { const last = marking[marking.length - 1]; const adj = last.marks + (slot.marks - sum); marking = adj > 0 ? [...marking.slice(0, -1), { ...last, marks: adj }] : []; } }
  const hit = g.sourceChunk != null ? hits.get(g.sourceChunk) : undefined;
  return {
    rowId: slot.rowId, type: slot.type, text: g.question.trim(), options: t.options ? options : [], pairs: slot.type === "MATCH" ? pairs : [], answer, altAnswers: g.altAnswers ?? [], explanation: g.explanation ?? "",
    marking, marks: slot.marks, difficulty: slot.difficulty, bloom: slot.bloom ?? ((BLOOMS as readonly string[]).includes(g.bloom ?? "") ? g.bloom! : "Remember"), chapter: slot.chapter,
    topic: g.topic ?? "", sourceRef: hit && ctx.source ? { document: ctx.source.title, ...(hit.page ? { page: hit.page } : {}) } : null,
  };
}

/** Generates one draft per slot (null where generation failed). Source passages are retrieved per chapter; page references come only from retrieved passages the model cites. */
export async function generateDrafts(ctx: GenCtx, slots: Slot[], o: { avoid?: string[]; instruction?: string } = {}): Promise<{ drafts: (Draft | null)[]; errors: string[] }> {
  const drafts: (Draft | null)[] = new Array(slots.length).fill(null); const errors: string[] = [];
  const BATCH = 8;
  for (let start = 0; start < slots.length; start += BATCH) {
    const idxs = slots.slice(start, start + BATCH).map((_, k) => start + k);
    for (let attempt = 0; attempt < 2; attempt++) {
      const todo = idxs.filter(i => !drafts[i]); if (!todo.length) break;
      const hits = new Map<number, Hit>(); const context: { id: number; chapter: string; text: string }[] = []; let cid = 1;
      if (ctx.source?.hasText) for (const ch of [...new Set(todo.map(i => slots[i].chapter))]) {
        const found = await retrieve(ctx.source._id, [ch, ...(ctx.topicsByChapter[ch] ?? [])].join(" "), 3);
        for (const h of found) { hits.set(cid, h); context.push({ id: cid, chapter: ch, text: h.text.slice(0, 900) }); cid++; }
      }
      const sp: SlotP[] = todo.map((i, n) => ({ n: n + 1, type: slots[i].type, marks: slots[i].marks, chapter: slots[i].chapter, difficulty: slots[i].difficulty, topics: ctx.topicsByChapter[slots[i].chapter] ?? [], bloom: slots[i].bloom, outcomes: ctx.outcomesByChapter?.[slots[i].chapter] }));
      try {
        const out = await ai(ctx.userId, "question_generation", { system: SYSTEM_TEACHER(ctx.board), prompt: questionPrompt({ standard: ctx.standard, subject: ctx.subject, language: ctx.language, slots: sp, context, avoid: o.avoid ?? [], instruction: o.instruction, competency: ctx.competency }), schema: GenOut });
        for (const g of out.questions) { const i = todo[g.slot - 1]; if (i === undefined || drafts[i]) continue; try { drafts[i] = normalize(slots[i], g, hits, ctx); } catch (e) { errors.push(`slot ${g.slot}: ${(e as Error).message}`); } }
      } catch (e) { errors.push((e as Error).message); if (/not configured|Groq error 4/.test((e as Error).message)) throw e; }
    }
  }
  return { drafts, errors };
}

const AnsOut = z.object({ answer: z.union([z.string(), z.number()]).transform(String), altAnswers: z.array(z.string()).nullish(), explanation: z.string().nullish(), marking: z.array(z.object({ step: z.string(), marks: z.coerce.number() })).nullish() });
/** AI-assisted answer + marking scheme for an existing (possibly teacher-edited) question. */
export async function generateAnswer(ctx: GenCtx, q: { type: string; text: string; options: string[]; marks: number; chapter: string }) {
  let context = "";
  if (ctx.source?.hasText) context = (await retrieve(ctx.source._id, q.chapter + " " + q.text, 3)).map(h => h.text.slice(0, 800)).join("\n---\n");
  const o = await ai(ctx.userId, "answer_generation", { system: SYSTEM_TEACHER(ctx.board), prompt: answerPrompt({ ...q, language: ctx.language, subject: ctx.subject, standard: ctx.standard }, context), schema: AnsOut });
  let answer = o.answer.trim();
  if (q.options.length) { const hit = q.options.find(x => x.toLowerCase() === answer.toLowerCase()); if (!hit) throw new Error("AI answer did not match an option"); answer = hit; }
  let marking = (o.marking ?? []).filter(m => m.marks > 0); const sum = marking.reduce((s, m) => s + m.marks, 0);
  if (q.marks < 2 || qtype(q.type).objective || Math.abs(sum - q.marks) > 1e-6) marking = q.marks >= 2 && !qtype(q.type).objective ? [] : [];
  return { answer, altAnswers: o.altAnswers ?? [], explanation: o.explanation ?? "", marking };
}
