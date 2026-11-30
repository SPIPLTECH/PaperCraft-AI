import { AcademicSource, School, SourceChunk } from "@/models";
import type { GenCtx } from "@/services/ai/questionService";
export async function buildGenCtx(userId: string, exam: any): Promise<GenCtx> {
  const school = await School.findById(exam.school).lean(); const topicsByChapter: Record<string, string[]> = {}; let source: GenCtx["source"] = null;
  const src: any = exam.source ? await AcademicSource.findOne({ _id: exam.source, owner: userId }).lean() : null;
  if (src) source = { _id: String(src._id), title: src.title, hasText: !!(await SourceChunk.exists({ source: src._id })) };
  for (const c of exam.chapters.filter((x: any) => x.selected)) topicsByChapter[c.name] = c.topics?.length ? c.topics : (src?.chapters?.find((s: any) => s.name === c.name)?.topics ?? []).map((t: any) => t.name);
  const outcomesByChapter: Record<string, string[]> = {}; if (exam.mode === "advanced") for (const c of exam.chapters.filter((x: any) => x.selected)) if (c.outcomes?.length) outcomesByChapter[c.name] = c.outcomes;
  return { userId, outcomesByChapter, competency: exam.mode === "advanced" && !!exam.competency, standard: exam.standard, subject: exam.subject, board: school?.board ?? "school", language: exam.paperLanguage, source, topicsByChapter };
}
export const toJSON = (d: any) => { const o = d.toObject ? d.toObject() : d; return JSON.parse(JSON.stringify(o)); };
