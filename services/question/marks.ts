import { Question } from "@/models";
import { qtype } from "@/lib/constants"; import { fitMarking } from "@/lib/paper";

/** Marks per question for a blueprint row; the blueprint is the single source of truth. */
export const rowMarks = (exam: any, rowId: string): number | undefined => exam.rows?.find((r: any) => r.id === rowId)?.marksEach;

/**
 * Brings every question of the examination in line with its blueprint row's "marks each" and rescales its marking scheme.
 * Questions keep the marks they were generated with otherwise, so a later change to the blueprint would show stale marks.
 */
export async function syncQuestionMarks(exam: any): Promise<number> {
  let changed = 0;
  for (const r of exam.rows ?? []) {
    const stale: any[] = await Question.find({ exam: exam._id, rowId: r.id, marks: { $ne: r.marksEach } });
    for (const q of stale) {
      q.marks = r.marksEach;
      q.marking = !qtype(q.type).objective && r.marksEach >= 2 ? fitMarking(q.marking, r.marksEach, q.answer) : [];
      await q.save(); changed++;
    }
  }
  return changed;
}
