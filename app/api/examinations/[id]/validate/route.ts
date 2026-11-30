import { route, owned } from "@/lib/api"; import { Examination, Question, School } from "@/models"; import { reviewQuestions } from "@/services/ai/paperQualityService"; import { toJSON } from "@/services/question/context"; import { ApiError } from "@/lib/api";
export const maxDuration = 180;
/** AI-assisted academic review (advisory). Deterministic checks run in the client/finalize via lib/validate. */
export const POST = route(async (_r, { params, userId }) => {
  const e: any = await owned(Examination, params.id, userId); const qs = toJSON({ qs: await Question.find({ exam: e._id }).sort({ order: 1 }).lean() }).qs;
  if (!qs.length) throw new ApiError(400, "Generate questions first");
  const school: any = await School.findById(e.school).lean();
  return { issues: await reviewQuestions(userId, school?.board ?? "school", e.paperLanguage, qs) };
}, { rate: { name: "review", max: 30, windowMs: 3600_000 } });
