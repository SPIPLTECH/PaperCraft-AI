import { z } from "zod";
import { ai } from "./index";
import { SYSTEM_TEACHER, questionPrompt, answerPrompt, type SlotP } from "./prompts";
import { retrieve, type Hit } from "@/services/document/retrieve";
import { BLOOMS, qtype, type Lang } from "@/lib/constants";
import type { Slot } from "@/lib/planner"; import { fitMarking } from "@/lib/paper";

export interface Draft { rowId: string; type: string; text: string; options: string[]; pairs: { left: string; right: string }[]; answer: string; altAnswers: string[]; explanation: string; marking: { step: string; marks: number }[]; marks: number; difficulty: string; bloom: string; chapter: string; topic: string; sourceRef: { document: string; page?: number } | null }
export interface GenCtx { userId: string; standard: string; subject: string; board: string; language: Lang; source: { _id: string; title: string; hasText: boolean } | null; topicsByChapter: Record<string, string[]>; outcomesByChapter?: Record<string, string[]>; competency?: boolean }

// Lenient per-item schema: models often return booleans for True/False, numbers as strings, or option objects.
const str = z.union([z.string(), z.number(), z.boolean()]).transform(v => (typeof v === "boolean" ? (v ? "True" : "False") : String(v)));
const strList = z.array(z.union([str, z.object({ text: str }).transform(o => o.text)])).nullish().catch(null);
export const GenQ = z.object({
  slot: z.coerce.number(), question: str.pipe(z.string().min(2)), options: strList, pairs: z.array(z.object({ left: str, right: str })).nullish().catch(null),
  answer: str.default(""), altAnswers: strList, explanation: str.nullish().catch(null),
  marking: z.array(z.object({ step: str, marks: z.union([z.number(), z.string()]).transform(v => parseFloat(String(v)) || 0) })).nullish().catch(null), topic: str.nullish().catch(null), bloom: str.nullish().catch(null), sourceChunk: z.coerce.number().nullish().catch(null),
});
// Items are validated one by one, so a single malformed question no longer discards the whole batch.
const GenOut = z.object({ questions: z.array(z.unknown()) });
type G = z.infer<typeof GenQ>;

const norm = (x: string) => x.toLowerCase().replace(/\s+/g, " ").replace(/[.\s]+$/, "").trim();
/** Finds the option the model meant: exact text, a letter ("b", "(B)", "Option B"), or "b) text". */
export function matchOption(options: string[], answer: string): string | undefined {
  const a = answer.trim(); const exact = options.find(o => norm(o) === norm(a)); if (exact) return exact;
  const letter = /^(?:option\s*)?\(?([a-d])\)?[).:\s-]*(.*)$/i.exec(a);
  if (letter) { const byText = letter[2] && options.find(o => norm(o) === norm(letter[2])); if (byText) return byText; if (!letter[2] || letter[2].length < 2) return options[letter[1].toLowerCase().charCodeAt(0) - 97]; }
  const stripped = options.map(o => o.replace(/^\(?[a-d][).]\s*/i, "")); const k = stripped.findIndex(o => norm(o) === norm(a.replace(/^\(?[a-d][).]\s*/i, "")));
  if (k >= 0) return options[k];
  const loose = options.filter(o => norm(a).includes(norm(o)) || norm(o).includes(norm(a))); return loose.length === 1 ? loose[0] : undefined;
}

function normalize(slot: Slot, g: G, hits: Map<number, Hit>, ctx: GenCtx): Draft {
  const t = qtype(slot.type); const options = (g.options ?? []).map(o => o.trim().replace(/^\(?[a-dA-D][).]\s+/, "")).filter(Boolean); let answer = g.answer.trim();
  if (t.options) {
    if (options.length < 3) throw new Error("options missing");
    const hit = matchOption(options, answer); if (!hit) throw new Error("answer not in options"); answer = hit;
  }
  const pairs = (g.pairs ?? []).filter(p => p.left && p.right);
  if (slot.type === "MATCH" && pairs.length < 3) throw new Error("pairs missing");
  if (slot.type === "TF") { const v = answer.toLowerCase(); if (/^(true|t|yes|correct|बरोबर|सत्य|सही)\b/.test(v)) answer = "True"; else if (/^(false|f|no|incorrect|wrong|चूक|असत्य|गलत)\b/.test(v)) answer = "False"; }
  if (!answer && slot.type !== "MATCH") throw new Error("answer missing");
  const marking = t.objective || slot.marks < 2 ? [] : fitMarking(g.marking ?? [], slot.marks, answer);
  const hit = g.sourceChunk != null ? hits.get(g.sourceChunk) : undefined;
  return {
    rowId: slot.rowId, type: slot.type, text: g.question.trim(), options: t.options ? options : [], pairs: slot.type === "MATCH" ? pairs : [], answer, altAnswers: g.altAnswers ?? [], explanation: g.explanation ?? "",
    marking, marks: slot.marks, difficulty: slot.difficulty, bloom: slot.bloom ?? ((BLOOMS as readonly string[]).includes(g.bloom ?? "") ? g.bloom! : "Remember"), chapter: slot.chapter,
    topic: g.topic ?? "", sourceRef: hit && ctx.source ? { document: ctx.source.title, ...(hit.page ? { page: hit.page } : {}) } : null,
  };
}

/**
 * Generates one draft per slot (null only where every attempt failed or time ran out). Source passages are retrieved per chapter;
 * page references come only from retrieved passages the model cites. Batches run a few at a time; missing slots are retried in smaller batches.
 */
export async function generateDrafts(ctx: GenCtx, slots: Slot[], o: { avoid?: string[]; instruction?: string; deadline?: number } = {}): Promise<{ drafts: (Draft | null)[]; errors: string[] }> {
  const drafts: (Draft | null)[] = new Array(slots.length).fill(null); const errors: string[] = [];
  const avoid = [...(o.avoid ?? [])];
  // Stop starting new batches near the route's time limit, so finished questions are still saved.
  const deadline = o.deadline ?? Date.now() + 240_000; let timedOut = false;
  // Long answers need more output, so batch fewer of them per request to avoid truncated JSON.
  const size = (i: number) => (slots[i].marks >= 4 ? 3 : slots[i].marks >= 2 ? 5 : 8);
  const CONCURRENCY = Math.max(1, Number(process.env.AI_CONCURRENCY ?? 3));
  const ATTEMPTS = 4; let shrink = 1; let fatal: Error | null = null;

  const runBatch = async (todo: number[]) => {
    const perChapter = Math.max(1, Math.min(3, Math.floor(6 / new Set(todo.map(i => slots[i].chapter)).size))); // keep the prompt small
    const hits = new Map<number, Hit>(); const context: { id: number; chapter: string; text: string }[] = []; let cid = 1;
    if (ctx.source?.hasText) for (const ch of [...new Set(todo.map(i => slots[i].chapter))]) {
      const found = await retrieve(ctx.source._id, [ch, ...(ctx.topicsByChapter[ch] ?? [])].join(" "), perChapter).catch(() => []);
      for (const h of found) { hits.set(cid, h); context.push({ id: cid, chapter: ch, text: h.text.slice(0, 700) }); cid++; }
    }
    const sp: SlotP[] = todo.map((i, k) => ({ n: k + 1, type: slots[i].type, marks: slots[i].marks, chapter: slots[i].chapter, difficulty: slots[i].difficulty, topics: ctx.topicsByChapter[slots[i].chapter] ?? [], bloom: slots[i].bloom, outcomes: ctx.outcomesByChapter?.[slots[i].chapter] }));
    try {
      const out = await ai(ctx.userId, "question_generation", { system: SYSTEM_TEACHER(ctx.board), prompt: questionPrompt({ standard: ctx.standard, subject: ctx.subject, language: ctx.language, slots: sp, context, avoid: avoid.slice(-40), instruction: o.instruction, competency: ctx.competency }), schema: GenOut });
      const items = out.questions.map(x => GenQ.safeParse(x)).filter(r => r.success).map(r => r.data as G);
      // Fall back to position when the model numbers slots wrongly.
      const bySlot = new Map<number, G>(); items.forEach(g => { if (g.slot >= 1 && g.slot <= todo.length && !bySlot.has(g.slot)) bySlot.set(g.slot, g); });
      if (bySlot.size < items.length && items.length === todo.length) items.forEach((g, k) => bySlot.set(k + 1, g));
      for (const [n2, g] of bySlot) { const i = todo[n2 - 1]; if (i === undefined || drafts[i]) continue; try { drafts[i] = normalize(slots[i], g, hits, ctx); avoid.push(drafts[i]!.text.slice(0, 120)); } catch (e) { errors.push(`${slots[i].type} question: ${(e as Error).message}`); } }
    } catch (e: any) {
      errors.push(e.message); if (e.fatal || /not configured|(?:Groq|AI) error 40[013]/.test(e.message)) fatal = e;
      if (e.tooLarge || e.truncated) shrink = Math.min(8, shrink * 2); // request or reply too big: ask for fewer questions per call
    }
  };

  for (let attempt = 0; attempt < ATTEMPTS && !fatal; attempt++) {
    const missing = slots.map((_, i) => i).filter(i => !drafts[i]); if (!missing.length) break;
    if (attempt >= 2) shrink = Math.max(shrink, 2); // later attempts ask for fewer questions at a time
    const batches: number[][] = [];
    for (let start = 0; start < missing.length;) { const n = Math.max(1, Math.floor(size(missing[start]) / shrink)); batches.push(missing.slice(start, start + n)); start += n; }
    let next = 0;
    const worker = async () => {
      while (next < batches.length && !fatal) {
        if (Date.now() > deadline) { timedOut = true; return; }
        await runBatch(batches[next++]);
      }
    };
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, batches.length) }, worker));
    if (timedOut) break;
  }
  if (fatal && !drafts.some(Boolean)) throw fatal;
  if (timedOut && drafts.some(d => !d)) errors.push("Time limit reached before every question was written. Run Generate again to fill the rest.");
  return { drafts, errors };
}

const AnsOut = z.object({ answer: str, altAnswers: z.array(z.string()).nullish(), explanation: z.string().nullish(), marking: z.array(z.object({ step: z.string(), marks: z.coerce.number() })).nullish() });
/** AI-assisted answer + marking scheme for an existing (possibly teacher-edited) question. */
export async function generateAnswer(ctx: GenCtx, q: { type: string; text: string; options: string[]; marks: number; chapter: string }) {
  let context = "";
  if (ctx.source?.hasText) context = (await retrieve(ctx.source._id, q.chapter + " " + q.text, 3)).map(h => h.text.slice(0, 800)).join("\n---\n");
  const o = await ai(ctx.userId, "answer_generation", { system: SYSTEM_TEACHER(ctx.board), prompt: answerPrompt({ ...q, language: ctx.language, subject: ctx.subject, standard: ctx.standard }, context), schema: AnsOut });
  let answer = o.answer.trim();
  if (q.options.length) { const hit = matchOption(q.options, answer); if (!hit) throw new Error("AI answer did not match an option"); answer = hit; }
  const marking = q.marks < 2 || qtype(q.type).objective ? [] : fitMarking(o.marking ?? [], q.marks, answer);
  return { answer, altAnswers: o.altAnswers ?? [], explanation: o.explanation ?? "", marking };
}
