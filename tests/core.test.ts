import assert from "node:assert/strict";
import { checkBlueprint, totals, distributeMarks, autoWeightage, defaultBlueprint } from "../lib/blueprint";
import { planSlots } from "../lib/planner";
import { validateExam, validateAllSets } from "../lib/validate";
import { buildPaper } from "../lib/paper";
import { DEFAULT_SHARES } from "../lib/constants";
import type { BlueprintRow, Exam, Question } from "../types";
const r = (type: string, count: number, attempt: number, marksEach: number): BlueprintRow => ({ id: type, type, count, attempt, marksEach });
const rows = [r("MCQ", 5, 5, 1), r("FILL", 5, 5, 1), r("TF", 5, 5, 1), r("ONE_LINE", 5, 5, 1), r("SHORT", 6, 5, 2), r("DESCRIPTIVE", 3, 2, 5)];
assert.deepEqual(totals(rows), { questions: 29, attemptQuestions: 27, marksOffered: 47, marksAttempt: 40 });
assert.equal(checkBlueprint(rows, 40, 14).valid, true);
assert.equal(checkBlueprint(rows, 40, 41).valid, false);
assert.equal(checkBlueprint(rows, 50).valid, false);
assert.equal(checkBlueprint([r("MCQ", 3, 4, 1)], 4).valid, false);
assert.deepEqual(distributeMarks(40, DEFAULT_SHARES), { Easy: 12, Moderate: 20, Challenging: 8 });
assert.equal(autoWeightage(["a", "b", "c"], 40).reduce((s, c) => s + c.marks, 0), 40);
for (const M of [10, 20, 25, 30, 40, 50, 60, 80, 100]) { const b = defaultBlueprint(M); const c = checkBlueprint(b, M); assert.ok(c.valid, `default blueprint ${M}: ${c.errors}`); }
// planner: chapter weightage 15/10/15 of 40
const ch = [{ name: "Gravitation", marks: 15 }, { name: "Periodic", marks: 10 }, { name: "Chemical", marks: 15 }];
const plan = planSlots(rows, ch, DEFAULT_SHARES);
assert.deepEqual(plan.map(p => p.length), rows.map(x => x.count));
const got: Record<string, number> = {}; plan.forEach((slots, i) => slots.forEach(s => (got[s.chapter] = (got[s.chapter] ?? 0) + s.marks * Math.min(1, rows[i].attempt / rows[i].count))));
assert.ok(Math.abs(got["Gravitation"] - 15) <= 3 && Math.abs(got["Periodic"] - 10) <= 3 && Math.abs(got["Chemical"] - 15) <= 3, JSON.stringify(got));
// validation + paper
const exam = { _id: "e1", rows, maxMarks: 40, passingMarks: 14, durationMin: 90, standard: "10", subject: "Science", name: "Unit Test", academicYear: "2026–27", chapters: ch.map(c => ({ ...c, selected: true, topics: [] })), difficultyShares: DEFAULT_SHARES, sets: ["A", "B"], instructions: [], paperLanguage: "english", keyLanguage: "english", layout: "standard", answerSpace: false } as unknown as Exam;
const qs: Question[] = []; plan.forEach((slots, ri) => slots.forEach((s, i) => qs.push({ _id: `${rows[ri].id}${i}`, exam: "e1", rowId: s.rowId, order: i, type: s.type, text: `Unique question number ${ri}-${i} about ${s.chapter} concept ${i * 7 + ri}`, options: s.type === "MCQ" ? ["a1", "b2", "c3", "d4"] : [], pairs: [], answer: s.type === "MCQ" ? "b2" : "ans", altAnswers: [], explanation: "", setLabel: "A", marking: s.marks >= 2 ? [{ step: "x", marks: s.marks }] : [], marks: s.marks, difficulty: s.difficulty, bloom: "Remember", chapter: s.chapter, topic: "", locked: false, edited: false })));
const issues = validateExam(exam, qs);
assert.equal(issues.filter(i => i.level === "error").length, 0, JSON.stringify(issues.filter(i => i.level === "error")));
const pa = buildPaper(exam, null, qs, "A", "paper"), pb = buildPaper(exam, null, qs, "B", "paper");
assert.equal(pa.sections.length, 6); assert.equal(pa.sections[0].marksTotal, 5);
assert.notDeepEqual(pa.sections[4].items.map(i => i.id), pb.sections[4].items.map(i => i.id));
assert.equal(buildPaper(exam, null, qs, "A", "key").sections[0].items[0].answer, "b) b2");
// removing a question must be flagged
assert.ok(validateExam(exam, qs.slice(1)).some(i => i.code === "MISSING_QUESTIONS"));
// Bloom planning (advanced mode)
import { DEFAULT_BLOOM } from "../lib/constants";
const bplan = planSlots(rows, ch, DEFAULT_SHARES, DEFAULT_BLOOM); const bm: Record<string, number> = {}; bplan.flat().forEach(s => (bm[s.bloom!] = (bm[s.bloom!] ?? 0) + s.marks));
assert.ok(Object.keys(bm).length >= 4, JSON.stringify(bm));
// Equivalent sets: independent questions are used for Set B, and validation flags a repeat
const exam2 = { ...exam, setMode: "equivalent" } as Exam;
const qB = qs.map(q => ({ ...q, _id: q._id + "B", setLabel: "B", text: "Different text entirely " + q._id + " zebra quartz" }));
const pB = buildPaper(exam2, null, [...qs, ...qB], "B", "paper"); assert.ok(pB.sections[0].items[0].text.startsWith("Different text"));
assert.equal(validateAllSets(exam2, [...qs, ...qB]).filter(i => i.level === "error").length, 0);
assert.ok(validateAllSets(exam2, [...qs, ...qs.map(q => ({ ...q, _id: q._id + "C", setLabel: "B" }))]).some(i => i.code === "SET_SAME"));
console.log("All core tests passed");
