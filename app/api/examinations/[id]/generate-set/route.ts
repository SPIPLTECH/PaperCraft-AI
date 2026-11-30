import { z } from "zod"; import { route, owned, ApiError } from "@/lib/api"; import { Examination, Question } from "@/models";
import { notify } from "@/services/notify"; import { buildGenCtx, toJSON } from "@/services/question/context"; import { generateDrafts } from "@/services/ai/questionService";
export const maxDuration = 300;
/** Equivalent paper set: for every Set A question, generate a different question with the same section, type, marks, chapter and difficulty. */
export const POST = route(async (req, { params, userId }) => {
  const { set, regenerate } = z.object({ set: z.string().max(3), regenerate: z.boolean().default(false) }).parse(await req.json());
  const e: any = await owned(Examination, params.id, userId);
  if (e.setMode !== "equivalent") throw new ApiError(400, "Switch Paper sets to “Equivalent (different questions)” first.");
  if (!e.sets.includes(set) || set === e.sets[0]) throw new ApiError(400, "Choose one of the additional sets.");
  const base: any[] = await Question.find({ exam: e._id, owner: userId, setLabel: e.sets[0] }).sort({ order: 1 }).lean();
  if (!base.length) throw new ApiError(400, `Generate Set ${e.sets[0]} first.`);
  if (regenerate) await Question.deleteMany({ exam: e._id, owner: userId, setLabel: set, locked: false });
  const have: any[] = await Question.find({ exam: e._id, setLabel: set }).lean(); const ctx = await buildGenCtx(userId, e);
  const todo = base.filter(b => !have.some(h => h.order === b.order && h.rowId === b.rowId));
  const avoid = [...base, ...have].map(q => q.text.slice(0, 120)); let created = 0, failed = 0; const errors: string[] = [];
  const { drafts, errors: errs } = await generateDrafts(ctx, todo.map(b => ({ rowId: b.rowId, type: b.type, marks: b.marks, chapter: b.chapter, difficulty: b.difficulty, bloom: e.mode === "advanced" ? b.bloom : undefined })), { avoid, instruction: "Test the same concept as a typical question of this kind but with different content, data and wording." });
  errors.push(...errs);
  for (let i = 0; i < drafts.length; i++) { const d = drafts[i]; if (!d) { failed++; continue; } await Question.create({ ...d, owner: userId, exam: e._id, setLabel: set, order: todo[i].order }); created++; }
  await notify(userId, `Set ${set} generated`, `${e.name}: ${created} questions`, `/exams/${e._id}`);
  const questions = await Question.find({ exam: e._id, owner: userId }).sort({ order: 1 }).lean();
  return { created, failed, errors: errors.slice(0, 5), questions: toJSON({ questions }).questions };
}, { rate: { name: "genset", max: 30, windowMs: 3600_000 } });
