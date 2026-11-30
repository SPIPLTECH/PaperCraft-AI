import crypto from "crypto";
import { QuestionBank } from "@/models";
export const fingerprint = (type: string, text: string) => crypto.createHash("sha1").update(type + "|" + text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")).digest("hex");
/** Saves teacher-approved questions to the private personal bank (deduplicated) and records usage. */
export async function saveToBank(userId: string, exam: any, qs: any[], opts: { recordUsage: boolean; board?: string }) {
  let saved = 0;
  for (const q of qs) {
    const fp = fingerprint(q.type, q.text);
    let b: any = await QuestionBank.findOne({ owner: userId, fingerprint: fp });
    if (!b) { b = await QuestionBank.create({ owner: userId, fingerprint: fp, text: q.text, type: q.type, options: q.options, pairs: q.pairs, answer: q.answer, altAnswers: q.altAnswers, explanation: q.explanation, marking: q.marking, board: opts.board, standard: exam.standard, subject: exam.subject, chapter: q.chapter, topic: q.topic, marks: q.marks, difficulty: q.difficulty, bloom: q.bloom, source: q.sourceRef?.document, usage: [] }); saved++; }
    if (opts.recordUsage && !b.usage.some((u: any) => String(u.exam) === String(exam._id))) { b.usage.push({ exam: exam._id, name: exam.name, at: new Date() }); await b.save(); }
  }
  return saved;
}
