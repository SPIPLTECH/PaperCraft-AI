import { z } from "zod"; import { route, owned } from "@/lib/api"; import { Examination, School } from "@/models"; import { suggestBlueprint } from "@/services/ai/paperQualityService";
export const maxDuration = 120;
export const POST = route(async (req, { userId }) => {
  const { examId } = z.object({ examId: z.string() }).parse(await req.json()); const e: any = await owned(Examination, examId, userId); const school: any = await School.findById(e.school).lean();
  return suggestBlueprint(userId, { maxMarks: e.maxMarks, durationMin: e.durationMin, standard: e.standard, subject: e.subject, chapters: e.chapters.filter((c: any) => c.selected).map((c: any) => c.name), board: school?.board ?? "school" });
}, { rate: { name: "bp", max: 40, windowMs: 3600_000 } });
