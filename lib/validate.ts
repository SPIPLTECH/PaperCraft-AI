import { checkBlueprint } from "./blueprint";
import { distributeMarks } from "./blueprint";
import { estimateMinutes } from "./timing";
import { qtype, type Bloom, type Difficulty } from "./constants";
import type { Exam, Issue, Question } from "@/types";

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
function jaccard(a: string, b: string) { const A = new Set(norm(a).split(" ")), B = new Set(norm(b).split(" ")); let i = 0; A.forEach(x => B.has(x) && i++); return i / (A.size + B.size - i || 1); }

/** Deterministic structural validation. Never modifies the paper. */
export function validateExam(exam: Exam, questions: Question[]): Issue[] {
  const out: Issue[] = []; const add = (level: Issue["level"], code: string, message: string, questionId?: string) => out.push({ level, code, message, questionId });
  const bp = checkBlueprint(exam.rows, exam.maxMarks, exam.passingMarks);
  bp.errors.forEach(m => add("error", "BLUEPRINT", m));
  const selected = exam.chapters.filter(c => c.selected);
  const cw = selected.reduce((s, c) => s + c.marks, 0);
  if (selected.length && cw !== exam.maxMarks) add("error", "WEIGHTAGE_SUM", `Chapter weightage totals ${cw} marks but maximum marks is ${exam.maxMarks}.`);
  if (!questions.length) { add("info", "NO_QUESTIONS", "No questions generated yet."); return out; }

  // numbering + completeness per row
  for (const r of exam.rows) {
    const qs = questions.filter(q => q.rowId === r.id);
    if (qs.length < r.count) add("error", "MISSING_QUESTIONS", `${r.label || qtype(r.type).label}: ${qs.length} of ${r.count} questions present.`);
    if (qs.length > r.count) add("error", "EXTRA_QUESTIONS", `${r.label || qtype(r.type).label}: ${qs.length} questions but blueprint expects ${r.count}.`);
    const compulsory = r.attempt >= r.count && !r.orAlternatives;
    if (!compulsory && qs.length) {
      if (!qs.every(q => q.marks === qs[0].marks)) add("error", "CHOICE_EQUIVALENCE", `${r.label || qtype(r.type).label}: questions offered as a choice must carry equal marks.`);
      const nonSkippable = (c: string) => qs.filter(q => q.chapter === c).length - (r.count - r.attempt);
      if (r.orAlternatives) for (let i = 0; i + 1 < qs.length; i += 2) { if (qs[i].chapter !== qs[i + 1].chapter) add("warning", "OR_CHAPTER", `OR pair ${Math.floor(i / 2) + 1} in ${r.label || qtype(r.type).label} spans different chapters, so a chapter could be avoided.`, qs[i]._id); }
      else selected.forEach(c => { const n = qs.filter(q => q.chapter === c.name).length; if (n > 0 && nonSkippable(c.name) <= 0) add("info", "CHOICE_COVERAGE", `Internal choice in ${r.label || qtype(r.type).label} lets a student skip "${c.name}" in this section.`); });
    }
  }
  const orphan = questions.filter(q => !exam.rows.some(r => r.id === q.rowId));
  orphan.forEach(q => add("error", "ORPHAN", "A question belongs to a section that no longer exists in the blueprint.", q._id));

  // actual attempted marks from real questions
  let attemptMarks = 0;
  for (const r of exam.rows) { const qs = questions.filter(q => q.rowId === r.id); if (!qs.length) continue; attemptMarks += r.attempt >= r.count && !r.orAlternatives ? qs.reduce((s, q) => s + q.marks, 0) : r.attempt * qs[0].marks; }
  const allGenerated = exam.rows.every(r => questions.filter(q => q.rowId === r.id).length >= r.count);
  if (allGenerated && attemptMarks !== exam.maxMarks) add("error", "MARKS_MISMATCH", `Questions to be attempted carry ${attemptMarks} marks but maximum marks is ${exam.maxMarks}. Adjust marks or the blueprint.`);

  // chapter coverage & weightage (attempt-weighted estimate)
  if (selected.length) {
    const est: Record<string, number> = {};
    for (const r of exam.rows) { const qs = questions.filter(q => q.rowId === r.id); const factor = qs.length ? Math.min(1, r.attempt / Math.max(r.count, 1)) : 1; qs.forEach(q => { est[q.chapter] = (est[q.chapter] ?? 0) + q.marks * factor; }); }
    selected.forEach(c => {
      if (!(est[c.name] > 0)) add("error", "CHAPTER_UNCOVERED", `Selected chapter "${c.name}" has no questions.`);
      else if (allGenerated && Math.abs(est[c.name] - c.marks) > Math.max(1, c.marks * 0.15)) add("warning", "WEIGHTAGE_DEVIATION", `"${c.name}": about ${est[c.name].toFixed(1)} marks of questions against a weightage of ${c.marks}.`);
    });
    questions.filter(q => q.chapter && !selected.some(c => c.name === q.chapter)).forEach(q => add("error", "UNSELECTED_CHAPTER", `Question belongs to "${q.chapter}", which is not a selected chapter.`, q._id));
  }

  // difficulty by marks
  if (allGenerated) {
    const target = distributeMarks(exam.maxMarks, exam.difficultyShares) as Record<Difficulty, number>;
    const got: Record<Difficulty, number> = { Easy: 0, Moderate: 0, Challenging: 0 };
    for (const r of exam.rows) { const qs = questions.filter(q => q.rowId === r.id); const f = Math.min(1, r.attempt / Math.max(r.count, 1)); qs.forEach(q => (got[q.difficulty] += q.marks * f)); }
    (Object.keys(target) as Difficulty[]).forEach(d => { if (Math.abs(got[d] - target[d]) > Math.max(2, exam.maxMarks * 0.1)) add("warning", "DIFFICULTY", `${d}: ${got[d].toFixed(0)} marks against a target of ${target[d]} (difficulty is an estimate; review).`); });
  }

  if (exam.mode === "advanced" && allGenerated && exam.bloomShares) {
    const bt = distributeMarks(exam.maxMarks, exam.bloomShares) as Record<Bloom, number>; const bg = {} as Record<Bloom, number>;
    for (const r of exam.rows) { const f = Math.min(1, r.attempt / Math.max(r.count, 1)); questions.filter(q => q.rowId === r.id).forEach(q => (bg[q.bloom] = (bg[q.bloom] ?? 0) + q.marks * f)); }
    (Object.keys(bt) as Bloom[]).forEach(k => { if (Math.abs((bg[k] ?? 0) - bt[k]) > Math.max(3, exam.maxMarks * 0.12)) add("warning", "BLOOM", `Bloom's "${k}": about ${(bg[k] ?? 0).toFixed(0)} marks against a target of ${bt[k]} (AI-assisted classification; review).`); });
  }
  // duplicates
  for (let i = 0; i < questions.length; i++) for (let j = i + 1; j < questions.length; j++) if (jaccard(questions[i].text, questions[j].text) >= 0.8) add("warning", "DUPLICATE", `Questions look like duplicates: "${questions[i].text.slice(0, 60)}…" and "${questions[j].text.slice(0, 60)}…"`, questions[j]._id);

  // answer key completeness + MCQ sanity + marking sums
  for (const q of questions) {
    const t = qtype(q.type); const tag = `${t.label} "${q.text.slice(0, 50)}…"`;
    if (!q.answer?.trim() && !(q.type === "MATCH" && q.pairs.length)) add("error", "NO_ANSWER", `${tag} has no answer in the key.`, q._id);
    if (t.options) {
      const opts = q.options.map(norm);
      if (q.options.length < 2) add("error", "MCQ_OPTIONS", `${tag} needs options.`, q._id);
      if (new Set(opts).size !== opts.length) add("warning", "MCQ_DUP_OPTIONS", `${tag} has duplicate options (possible multiple correct answers).`, q._id);
      if (!q.options.some(o => norm(o) === norm(q.answer))) add("error", "MCQ_ANSWER", `${tag}: answer does not match any option.`, q._id);
    }
    if (q.type === "MATCH" && q.pairs.length < 2) add("error", "MATCH_PAIRS", `${tag} needs at least 2 pairs.`, q._id);
    if (!t.objective && q.marks >= 2) {
      const s = q.marking.reduce((a, m) => a + m.marks, 0);
      if (!q.marking.length) add("warning", "NO_SCHEME", `${tag} has no step-wise marking scheme.`, q._id);
      else if (Math.abs(s - q.marks) > 1e-6) add("error", "SCHEME_SUM", `${tag}: marking scheme totals ${s} but question carries ${q.marks}.`, q._id);
    }
    if (!q.chapter) add("warning", "NO_CHAPTER", `${tag} has no chapter.`, q._id);
  }
  // time
  const est = exam.timeOverrideMin ?? estimateMinutes(exam.rows, exam.standard, questions);
  if (est > exam.durationMin) add("warning", "TIME", `Estimated answering time ${est} minutes against the prescribed ${exam.durationMin} minutes.`);
  return out;
}

/** Validates every paper set. Equivalent sets are checked on their own questions; shuffled sets share Set A. */
export function validateAllSets(exam: Exam, all: Question[]): Issue[] {
  const first = exam.sets[0]; const out = validateExam(exam, all.filter(q => q.setLabel === first || !q.setLabel));
  if (exam.setMode === "equivalent") for (const s of exam.sets.slice(1)) {
    const qs = all.filter(q => q.setLabel === s);
    if (!qs.length) { out.push({ level: "warning", code: "SET_EMPTY", message: `Set ${s} has no questions yet. Generate it from Set ${first}.` }); continue; }
    validateExam(exam, qs).filter(i => i.level !== "info").forEach(i => out.push({ ...i, message: `Set ${s}: ${i.message}` }));
    const A = all.filter(q => q.setLabel === first || !q.setLabel);
    for (const r of exam.rows) { const a = A.filter(q => q.rowId === r.id), b = qs.filter(q => q.rowId === r.id); const ma = a.reduce((x, q) => x + q.marks, 0), mb = b.reduce((x, q) => x + q.marks, 0); if (a.length && b.length && ma !== mb) out.push({ level: "error", code: "SET_MARKS", message: `Set ${s} differs from Set ${first} in marks for a section (${mb} vs ${ma}).` }); }
    qs.forEach(q => { if (A.some(a => jaccard(a.text, q.text) >= 0.8)) out.push({ level: "warning", code: "SET_SAME", message: `Set ${s} repeats a Set ${first} question: "${q.text.slice(0, 60)}…"`, questionId: q._id }); });
  }
  return out;
}
