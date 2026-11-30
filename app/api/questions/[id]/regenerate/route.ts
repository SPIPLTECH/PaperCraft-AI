import { z } from "zod"; import { route, owned, ApiError } from "@/lib/api"; import { Question, Examination } from "@/models"; import { buildGenCtx } from "@/services/question/context"; import { generateDrafts } from "@/services/ai/questionService";
export const maxDuration = 120;
const B = z.object({ instruction: z.string().max(500).optional(), confirmLocked: z.boolean().default(false) });
export const POST = route(async (req, { params, userId }) => {
  const q: any = await owned(Question, params.id, userId); const b = B.parse(await req.json().catch(() => ({})));
  if (q.locked && !b.confirmLocked) throw new ApiError(409, "This question is locked. Confirm to overwrite it.", { locked: true });
  const e: any = await owned(Examination, String(q.exam), userId); const ctx = await buildGenCtx(userId, e);
  const others: any[] = await Question.find({ exam: e._id, _id: { $ne: q._id } }).select("text").lean();
  const { drafts, errors } = await generateDrafts(ctx, [{ rowId: q.rowId, type: q.type, marks: q.marks, chapter: q.chapter, difficulty: q.difficulty }], { avoid: [q.text.slice(0, 120), ...others.map(o => o.text.slice(0, 120))], instruction: b.instruction });
  const d = drafts[0]; if (!d) throw new ApiError(502, `Could not generate a replacement. ${errors[0] ?? ""}`);
  q.set({ text: d.text, options: d.options, pairs: d.pairs, answer: d.answer, altAnswers: d.altAnswers, explanation: d.explanation, marking: d.marking, bloom: d.bloom, topic: d.topic, sourceRef: d.sourceRef ?? undefined, edited: false, fromBank: false, bankId: undefined });
  await q.save(); return { question: q };
}, { rate: { name: "regen", max: 120, windowMs: 3600_000 } });
