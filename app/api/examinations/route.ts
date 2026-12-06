import { route, owned } from "@/lib/api"; import { Examination, School, AcademicSource, PaperTemplate } from "@/models"; import { ExamCreate } from "@/lib/validations";
import { autoWeightage, defaultBlueprint } from "@/lib/blueprint"; import { toJSON } from "@/services/question/context";
export const GET = route(async (req, { userId }) => {
  const u = req.nextUrl.searchParams; const page = Math.max(1, Number(u.get("page") ?? 1)); const size = Math.min(50, Number(u.get("size") ?? 10)); const q: any = { owner: userId };
  const st = u.get("status"); if (st && st !== "all") q.status = st; else if (!st) q.status = { $ne: "archived" };
  if (u.get("q")) q.name = { $regex: u.get("q")!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  if (u.get("school")) q.school = u.get("school");
  const [items, total] = await Promise.all([Examination.find(q).sort({ createdAt: -1 }).skip((page - 1) * size).limit(size).populate("school", "name").lean(), Examination.countDocuments(q)]);
  return { items, total, page, pages: Math.ceil(total / size) };
});
export const POST = route(async (req, { userId }) => {
  const { template: templateId, ...b } = ExamCreate.parse(await req.json());
  const school: any = await owned(School, b.school, userId);
  // Saved rules (template): reuse the teacher's blueprint, instructions, format and difficulty mix for this class.
  const t: any = templateId ? await owned(PaperTemplate, templateId, userId) : null;
  const fromTemplate: any = t ? { layout: t.layout, answerSpace: t.answerSpace, ...(t.instructions?.length ? { instructions: t.instructions } : {}), ...(t.difficultyShares?.Easy != null ? { difficultyShares: t.difficultyShares } : {}) } : {};
  const rows = t?.rows?.length ? t.rows.map((r: any, i: number) => ({ id: "r" + Math.random().toString(36).slice(2, 6) + i, type: r.type, label: r.label, count: r.count, attempt: r.attempt, marksEach: r.marksEach, orAlternatives: r.orAlternatives })) : defaultBlueprint(b.maxMarks);
  let chapters: any[] = []; let source: any = null;
  if (b.source) { source = await owned(AcademicSource, b.source, userId); const names = source.chapters.map((c: any) => c.name); chapters = autoWeightage(names, b.maxMarks).map(c => ({ ...c, selected: true, topics: [] })); }
  const exam = await Examination.create({ ...b, owner: userId, source: b.source, chapters, rows, academicYear: b.academicYear || school.academicYear, layout: school.paperFormat?.layout ?? "standard", answerSpace: school.paperFormat?.answerSpace ?? false, ...fromTemplate,
    paperLanguage: /marathi/i.test(school.medium) ? "marathi" : /hindi/i.test(school.medium) ? "hindi" : "english", keyLanguage: /marathi/i.test(school.medium) ? "marathi" : /hindi/i.test(school.medium) ? "hindi" : "english" });
  return { exam: toJSON(exam) };
});
