import { z } from "zod"; import { route, owned, ApiError } from "@/lib/api"; import { Examination, Question, School } from "@/models"; import { validateAllSets } from "@/lib/validate"; import { toJSON } from "@/services/question/context"; import { notify } from "@/services/notify"; import { saveToBank } from "@/services/question/bank";
export const POST = route(async (req, { params, userId }) => {
  const { acceptWarnings } = z.object({ acceptWarnings: z.boolean().default(false) }).parse(await req.json().catch(() => ({})));
  const e: any = await owned(Examination, params.id, userId); const ej = toJSON(e); const qs = toJSON({ q: await Question.find({ exam: e._id }).sort({ order: 1 }).lean() }).q;
  const issues = validateAllSets(ej, qs);
  if (issues.some(i => i.level === "error")) throw new ApiError(422, "Fix the errors before finalizing.", { issues });
  if (!acceptWarnings && issues.some(i => i.level === "warning")) throw new ApiError(409, "There are warnings. Review them or confirm to finalize.", { issues });
  const school: any = await School.findById(e.school).lean();
  await saveToBank(userId, e, qs, { recordUsage: true, board: school?.board });
  e.status = "final"; await e.save(); await notify(userId, "Examination finalized", e.name, `/exams/${e._id}`); return { exam: toJSON(e), issues };
});
