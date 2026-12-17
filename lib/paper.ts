import { DEFAULT_INSTRUCTIONS, UI, qtype, type Lang } from "./constants";
import type { Exam, Question, SchoolT } from "@/types";

export type DocKind = "paper" | "key" | "scheme";
export interface PItem {
  id: string; no: number; text: string; options?: string[]; pairs?: { a: string[]; b: string[] };
  marks: number; showMarks: boolean; orBefore?: boolean; answer?: string; altAnswers?: string[];
  steps?: { step: string; marks: number }[]; explanation?: string; space?: boolean;
}
export interface PSection { no: number; heading: string; note?: string; marksTotal: number; items: PItem[] }
export interface PDoc {
  kind: DocKind; setLabel: string; lang: Lang; ui: Record<string, string>; docTitle?: string;
  header: { school: string; address?: string; contact?: string; logoUrl?: string; examLine: string; stdLine: string; time: string; max: string; date: string; roll: string; set?: string };
  instructions: string[]; sections: PSection[]; compact: boolean;
}

function hash(s: string) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return h >>> 0; }
function rng(seed: string) { let a = hash(seed); return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function shuffle<T>(arr: T[], seed: string): T[] { const r = rng(seed), a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const letter = (i: number) => String.fromCharCode(97 + i);

/**
 * Step-wise marking that always sums exactly to `marks` (in half-mark units).
 * AI steps that do not add up are rescaled instead of being dropped; with no steps, the model answer's points become the steps.
 */
export function fitMarking(steps: { step: string; marks: number }[] | undefined, marks: number, answer = ""): { step: string; marks: number }[] {
  const half = (n: number) => Math.round(n * 2) / 2;
  let s = (steps ?? []).filter(x => x.step?.trim() && x.marks > 0).map(x => ({ step: x.step.trim(), marks: x.marks }));
  if (!s.length) {
    const pts = answer.split(/\n+|(?<=[.;।])\s+(?=\S)/).map(x => x.replace(/^\s*(?:[-•*]|\(?[0-9ivx]+[).])\s*/i, "").trim()).filter(x => x.length > 2);
    const n = Math.max(1, Math.min(pts.length, Math.round(marks * 2)));
    if (n === 1) return [{ step: pts.length ? "Correct and complete answer" : "Correct answer", marks }];
    // group the points into n steps so long answers do not explode into dozens of steps
    const per = Math.ceil(pts.length / n); s = [];
    for (let i = 0; i < pts.length; i += per) s.push({ step: pts.slice(i, i + per).join(" ").slice(0, 160), marks: 1 });
  }
  const total = s.reduce((a, x) => a + x.marks, 0); if (Math.abs(total - marks) < 1e-6) return s;
  const scaled = s.map(x => ({ ...x, marks: Math.max(0.5, half((x.marks / total) * marks)) }));
  let diff = half(marks - scaled.reduce((a, x) => a + x.marks, 0));
  for (let i = scaled.length - 1; diff !== 0 && i >= 0; i--) { const take = diff > 0 ? diff : Math.max(diff, 0.5 - scaled[i].marks); scaled[i].marks = half(scaled[i].marks + take); diff = half(diff - take); }
  const out = scaled.filter(x => x.marks > 0);
  return Math.abs(out.reduce((a, x) => a + x.marks, 0) - marks) < 1e-6 ? out : [{ step: "Correct and complete answer", marks }];
}

export function matchLayout(q: Question) {
  const idx = shuffle(q.pairs.map((_, i) => i), q._id + "m");
  return { a: q.pairs.map(p => p.left), b: idx.map(i => q.pairs[i].right), key: q.pairs.map((_, i) => `${i + 1}-${letter(idx.indexOf(i))}`).join(", ") };
}
export function answerText(q: Question): string {
  if (q.type === "MATCH" && q.pairs.length) return matchLayout(q).key;
  if (q.options.length) { const i = q.options.findIndex(o => o.trim() === q.answer.trim()); return i >= 0 ? `${letter(i)}) ${q.options[i]}` : q.answer; }
  return q.answer;
}

/** "SUMMER EXAMINATION – FIRST UNIT TEST – 2026–27": season is skipped when the name already contains it. */
export function examLine(exam: Pick<Exam, "name" | "season" | "academicYear">) {
  const season = (exam.season ?? "").trim(); const name = exam.name.trim();
  const parts = [season && !name.toLowerCase().includes(season.toLowerCase()) ? (/exam/i.test(season) ? season : `${season} Examination`) : "", name, exam.academicYear ?? ""];
  return parts.filter(Boolean).join(" – ").toUpperCase();
}
export function buildPaper(exam: Exam, school: SchoolT | null, allQuestions: Question[], setLabel: string, kind: DocKind): PDoc {
  const first = exam.sets[0]; const own = allQuestions.filter(q => q.setLabel === setLabel);
  const independent = exam.setMode === "equivalent" && setLabel !== first && own.length > 0;
  const questions = independent ? own : allQuestions.filter(q => q.setLabel === first || !q.setLabel);
  const lang = kind === "paper" ? exam.paperLanguage : exam.keyLanguage;
  const ui = UI[lang];
  const sections: PSection[] = [];
  let secNo = 0;
  for (const row of exam.rows) {
    // The blueprint row decides the marks; stored question marks can lag behind a later blueprint edit.
    let qs = questions.filter(q => q.rowId === row.id).sort((a, b) => a.order - b.order).map(q => (q.marks === row.marksEach ? q : { ...q, marks: row.marksEach }));
    if (!qs.length) continue;
    if (setLabel !== first && !independent) {
      if (row.orAlternatives) { const pairs: Question[][] = []; for (let i = 0; i < qs.length; i += 2) pairs.push(qs.slice(i, i + 2)); qs = shuffle(pairs, exam._id + setLabel + row.id).flat(); }
      else qs = shuffle(qs, exam._id + setLabel + row.id);
    }
    secNo++;
    const compulsory = row.attempt >= row.count && !row.orAlternatives;
    const t = qtype(row.type);
    const marksTotal = compulsory ? qs.reduce((s, q) => s + q.marks, 0) : row.attempt * (qs[0]?.marks ?? row.marksEach);
    const uniform = qs.every(q => q.marks === qs[0].marks);
    const note = row.orAlternatives ? undefined : !compulsory ? ui.anyN.replace("{n}", String(row.attempt)).replace("{m}", String(row.count)) : undefined;
    sections.push({
      no: secNo, heading: row.label || t.heading[lang], note, marksTotal,
      items: qs.map((q, i): PItem => {
        const base: PItem = { id: q._id, no: i + 1, text: q.text, marks: q.marks, showMarks: !uniform || q.marks > 1, orBefore: !!row.orAlternatives && i % 2 === 1, space: exam.answerSpace && kind === "paper" && !t.objective };
        if (kind === "paper") {
          if (q.options.length) base.options = q.options;
          if (q.type === "MATCH" && q.pairs.length) { const m = matchLayout(q); base.pairs = { a: m.a, b: m.b }; }
          if (q.type === "MATCH") base.showMarks = false;
        } else {
          base.answer = answerText(q); base.showMarks = true;
          if (kind === "scheme") { base.altAnswers = q.altAnswers; base.steps = !t.objective && q.marks >= 2 ? fitMarking(q.marking, q.marks, q.answer) : undefined; base.explanation = q.explanation; }
        }
        return base;
      }),
    });
  }
  const instr = exam.instructions.length ? exam.instructions : school?.paperFormat?.instructions?.length ? school.paperFormat.instructions : DEFAULT_INSTRUCTIONS[lang];
  const fmtDate = exam.date ? new Date(exam.date).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" }) : "__________";
  return {
    kind, setLabel, lang, ui, compact: exam.layout === "compact",
    docTitle: kind === "key" ? ui.key : kind === "scheme" ? ui.scheme : undefined,
    header: {
      school: [school?.name].filter(Boolean).join(""), address: school?.address, logoUrl: school?.logoUrl,
      contact: [school?.contactNo && `Ph: ${school.contactNo}`, school?.email && `Email: ${school.email}`].filter(Boolean).join("  |  ") || undefined,
      examLine: examLine(exam),
      stdLine: `${ui.std.toUpperCase()} ${exam.standard} – ${exam.subject.toUpperCase()}`,
      time: `${ui.time}: ${exam.durationMin} min`, max: `${ui.max}: ${exam.maxMarks}${exam.printPassing ? `   (${ui.pass}: ${exam.passingMarks})` : ""}`, date: `${ui.date}: ${fmtDate}`, roll: `${ui.roll}: __________`,
      set: exam.sets.length > 1 ? `${ui.set} ${setLabel}` : undefined,
    },
    instructions: instr, sections,
  };
}
