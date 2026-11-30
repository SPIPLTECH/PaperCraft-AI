import { z } from "zod"; import { route, owned } from "@/lib/api"; import { QuestionBank, Question, Examination, School } from "@/models"; import { QPatch } from "@/lib/validations"; import { fingerprint, saveToBank } from "@/services/question/bank";
export const GET = route(async (req, { userId }) => {
  const u = req.nextUrl.searchParams; const page = Math.max(1, Number(u.get("page") ?? 1)); const size = 15; const q: any = { owner: userId };
  for (const k of ["standard", "subject", "type", "difficulty", "chapter", "bloom", "board"]) if (u.get(k)) q[k] = u.get(k);
  if (u.get("q")) q.text = { $regex: u.get("q")!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  const [items, total, standards, subjects] = await Promise.all([QuestionBank.find(q).sort({ createdAt: -1 }).skip((page - 1) * size).limit(size).lean(), QuestionBank.countDocuments(q), QuestionBank.distinct("standard", { owner: userId }), QuestionBank.distinct("subject", { owner: userId })]);
  return { items, total, page, pages: Math.ceil(total / size), facets: { standards, subjects } };
});
const Manual = QPatch.extend({ text: z.string().trim().min(2), type: z.string(), marks: z.number().positive(), board: z.string().optional(), standard: z.string().optional(), subject: z.string().optional() });
export const POST = route(async (req, { userId }) => {
  const body = await req.json();
  if (Array.isArray(body.questionIds)) {
    const qs: any[] = await Question.find({ _id: { $in: body.questionIds }, owner: userId }).lean(); if (!qs.length) return { saved: 0 };
    const e: any = await owned(Examination, String(qs[0].exam), userId); const school: any = await School.findById(e.school).lean();
    return { saved: await saveToBank(userId, e, qs, { recordUsage: false, board: school?.board }) };
  }
  const b = Manual.parse(body);
  return { item: await QuestionBank.create({ options: [], pairs: [], altAnswers: [], marking: [], difficulty: "Moderate", bloom: "Remember", ...b, answer: b.answer ?? "", owner: userId, fingerprint: fingerprint(b.type, b.text), usage: [] }) };
});
