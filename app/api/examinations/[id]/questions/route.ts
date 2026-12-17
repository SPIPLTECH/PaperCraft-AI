import { route, owned } from "@/lib/api"; import { Examination, Question } from "@/models"; import { QCreate } from "@/lib/validations"; import { rowMarks } from "@/services/question/marks";
export const POST = route(async (req, { params, userId }) => {
  const e: any = await owned(Examination, params.id, userId); const b = QCreate.parse(await req.json());
  const last: any = await Question.findOne({ exam: e._id, rowId: b.rowId }).sort({ order: -1 }).lean();
  const q = await Question.create({ setLabel: "A", options: [], pairs: [], answer: "", altAnswers: [], explanation: "", marking: [], difficulty: "Moderate", bloom: "Remember", chapter: "", topic: "", ...b, marks: rowMarks(e, b.rowId) ?? b.marks, owner: userId, exam: e._id, order: (last?.order ?? -1) + 1, edited: true, sourceRef: b.sourceRef ?? undefined });
  return { question: q };
});
