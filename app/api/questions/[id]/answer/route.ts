import { route, owned } from "@/lib/api"; import { Question, Examination } from "@/models"; import { buildGenCtx } from "@/services/question/context"; import { generateAnswer } from "@/services/ai/questionService";
export const maxDuration = 120;
/** AI-assisted answer + marking scheme for a (possibly edited) question. Returned for review; teacher saves via PATCH. */
export const POST = route(async (_r, { params, userId }) => {
  const q: any = await owned(Question, params.id, userId); const e: any = await owned(Examination, String(q.exam), userId);
  return { suggestion: await generateAnswer(await buildGenCtx(userId, e), { type: q.type, text: q.text, options: q.options, marks: q.marks, chapter: q.chapter }) };
}, { rate: { name: "answer", max: 120, windowMs: 3600_000 } });
