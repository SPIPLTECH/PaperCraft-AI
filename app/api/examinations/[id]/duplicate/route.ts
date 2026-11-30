import { route, owned } from "@/lib/api"; import { Examination, Question } from "@/models"; import { toJSON } from "@/services/question/context";
export const POST = route(async (_r, { params, userId }) => {
  const e: any = await owned(Examination, params.id, userId); const o = toJSON(e); delete o._id; delete o.createdAt; delete o.updatedAt; delete o.__v;
  const copy: any = await Examination.create({ ...o, name: `${o.name} (copy)`, status: "draft" });
  const qs: any[] = await Question.find({ exam: e._id }).lean();
  if (qs.length) await Question.insertMany(qs.map(({ _id, createdAt, updatedAt, __v, bankId, ...q }) => ({ ...q, exam: copy._id })));
  return { exam: toJSON(copy) };
});
