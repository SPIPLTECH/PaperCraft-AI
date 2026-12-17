import { route, owned, ApiError } from "@/lib/api"; import { Examination, School, Question, AcademicSource } from "@/models"; import { ExamPatch } from "@/lib/validations"; import { toJSON } from "@/services/question/context"; import { syncQuestionMarks } from "@/services/question/marks";
export const GET = route(async (_r, { params, userId }) => {
  const e: any = await owned(Examination, params.id, userId); await syncQuestionMarks(e);
  const [school, questions, source] = await Promise.all([School.findById(e.school).lean(), Question.find({ exam: e._id, owner: userId }).sort({ order: 1 }).lean(), e.source ? AcademicSource.findById(e.source).select("title chapters status approved").lean() : null]);
  return { exam: toJSON(e), school, questions, source };
});
export const PATCH = route(async (req, { params, userId }) => {
  const e: any = await owned(Examination, params.id, userId); const b = ExamPatch.parse(await req.json());
  if (b.school) await owned(School, b.school, userId);
  if (b.source) await owned(AcademicSource, b.source, userId);
  if (b.status === "final") throw new ApiError(400, "Use the finalize action to finalize an examination");
  if (b.passingMarks !== undefined && b.passingMarks > (b.maxMarks ?? e.maxMarks)) throw new ApiError(400, "Passing marks cannot exceed maximum marks");
  e.set(b); await e.save(); if (b.rows) await syncQuestionMarks(e); return { exam: toJSON(e) };
});
export const DELETE = route(async (_r, { params, userId }) => { const e: any = await owned(Examination, params.id, userId); await Question.deleteMany({ exam: e._id }); await e.deleteOne(); return { ok: true }; });
