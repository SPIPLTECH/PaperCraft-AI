import { route, owned, ApiError } from "@/lib/api"; import { Question, Examination } from "@/models"; import { buildGenCtx } from "@/services/question/context"; import { generateDrafts } from "@/services/ai/questionService";
export const maxDuration = 120;
/** Returns alternative questions without saving; the teacher picks one and applies it via PATCH. */
export const POST = route(async (_r, { params, userId }) => {
  const q: any = await owned(Question, params.id, userId); const e: any = await owned(Examination, String(q.exam), userId); const ctx = await buildGenCtx(userId, e);
  const others: any[] = await Question.find({ exam: e._id }).select("text").lean(); const slot = { rowId: q.rowId, type: q.type, marks: q.marks, chapter: q.chapter, difficulty: q.difficulty };
  const { drafts, errors } = await generateDrafts(ctx, [slot, slot, slot], { avoid: others.map(o => o.text.slice(0, 120)), instruction: "Each of the three questions must test the same concept from a different angle." });
  const alts = drafts.filter(Boolean); if (!alts.length) throw new ApiError(502, `No alternatives could be generated. ${errors[0] ?? ""}`);
  return { alternatives: alts };
}, { rate: { name: "alts", max: 60, windowMs: 3600_000 } });
