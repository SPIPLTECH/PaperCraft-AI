import { z } from "zod";
import { BLOOMS, DIFFICULTIES } from "./constants";
export const Phone = z.string().trim().regex(/^\+?[0-9][0-9 -]{8,15}[0-9]$/, "Enter a valid contact number");
export const School = z.object({
  name: z.string().trim().min(2).max(120), address: z.string().max(300).optional(), teacherName: z.string().max(100).optional(),
  principalName: z.string().trim().max(100).optional(), principalDesignation: z.string().trim().max(80).optional(), contactNo: z.union([Phone, z.literal("")]).optional(), email: z.union([z.string().trim().toLowerCase().email(), z.literal("")]).optional(), academicYear: z.string().max(20).optional(),
  board: z.string().max(60).default("Maharashtra State Board"), medium: z.string().max(40).default("English"), standard: z.string().max(10).optional(), subject: z.string().max(80).optional(),
  paperFormat: z.object({ layout: z.enum(["standard", "compact"]).default("standard"), instructions: z.array(z.string().max(300)).max(15).default([]), answerSpace: z.boolean().default(false) }).default({ layout: "standard", instructions: [], answerSpace: false }),
});
const Lang = z.enum(["english", "marathi", "hindi"]);
export const Row = z.object({ id: z.string().min(1).max(20), type: z.string().max(30), label: z.string().max(120).optional(), count: z.number().int().min(0).max(100), attempt: z.number().int().min(0).max(100), marksEach: z.number().positive().max(100), orAlternatives: z.boolean().optional() });
export const ExamPatch = z.object({
  school: z.string().optional(), source: z.string().nullable().optional(), name: z.string().trim().min(2).max(150), standard: z.string().trim().min(1).max(10), subject: z.string().trim().min(1).max(100),
  date: z.string().max(30).optional(), academicYear: z.string().max(20).optional(), season: z.string().trim().max(60), durationMin: z.number().int().min(5).max(600), maxMarks: z.number().int().min(1).max(500), passingMarks: z.number().int().min(0).max(500), printPassing: z.boolean(),
  paperLanguage: Lang, keyLanguage: Lang, examMode: z.string().max(30), sets: z.array(z.string().max(3)).min(1).max(6), instructions: z.array(z.string().max(300)).max(15),
  mode: z.enum(["quick", "custom", "advanced"]), setMode: z.enum(["shuffle", "equivalent"]), competency: z.boolean(), bloomShares: z.object({ Remember: z.number().min(0).max(100), Understand: z.number().min(0).max(100), Apply: z.number().min(0).max(100), Analyse: z.number().min(0).max(100), Evaluate: z.number().min(0).max(100), Create: z.number().min(0).max(100) }), scope: z.enum(["all", "chapters", "topics"]),
  chapters: z.array(z.object({ name: z.string(), marks: z.number().min(0).max(500), selected: z.boolean(), topics: z.array(z.string()), outcomes: z.array(z.string()).optional() })).max(80), rows: z.array(Row).max(30),
  difficultyShares: z.object({ Easy: z.number().min(0).max(100), Moderate: z.number().min(0).max(100), Challenging: z.number().min(0).max(100) }),
  timeOverrideMin: z.number().int().min(1).max(600).nullable().optional(), answerSpace: z.boolean(), layout: z.enum(["standard", "compact"]), status: z.enum(["draft", "final", "archived"]),
}).partial();
export const ExamCreate = z.object({ school: z.string(), source: z.string().optional(), name: z.string().trim().min(2).max(150), standard: z.string().trim().min(1).max(10), subject: z.string().trim().min(1).max(100), date: z.string().optional(), academicYear: z.string().optional(), season: z.string().trim().max(60).optional(), template: z.string().optional(), durationMin: z.number().int().min(5).max(600).default(90), maxMarks: z.number().int().min(1).max(500).default(40), passingMarks: z.number().int().min(0).max(500).default(14) });
export const QPatch = z.object({
  text: z.string().trim().min(2).max(4000), options: z.array(z.string().max(500)).max(8), pairs: z.array(z.object({ left: z.string().max(300), right: z.string().max(300) })).max(10),
  answer: z.string().max(4000), altAnswers: z.array(z.string().max(1000)).max(10), explanation: z.string().max(4000), marking: z.array(z.object({ step: z.string().max(500), marks: z.number().min(0).max(100) })).max(15),
  marks: z.number().positive().max(100), difficulty: z.enum(DIFFICULTIES), bloom: z.enum(BLOOMS), chapter: z.string().max(200), topic: z.string().max(200), locked: z.boolean(), type: z.string().max(30),
  sourceRef: z.object({ document: z.string(), page: z.number().nullable().optional() }).nullable(),
  standard: z.string().max(10), subject: z.string().max(100), board: z.string().max(60), setLabel: z.string().max(3),
}).partial();
export const QCreate = QPatch.extend({ rowId: z.string(), text: z.string().trim().min(2).max(4000), type: z.string().max(30), marks: z.number().positive().max(100) });
export const Template = z.object({ name: z.string().trim().min(2).max(100), school: z.string().nullable().optional(), layout: z.enum(["standard", "compact"]).default("standard"), answerSpace: z.boolean().default(false), instructions: z.array(z.string().max(300)).max(15).default([]), rows: z.array(Row).max(30).default([]),
  standard: z.string().trim().max(10).optional(), subject: z.string().trim().max(100).optional(), season: z.string().trim().max(60).optional(),
  durationMin: z.number().int().min(5).max(600).nullable().optional(), maxMarks: z.number().int().min(1).max(500).nullable().optional(), passingMarks: z.number().int().min(0).max(500).nullable().optional(),
  difficultyShares: z.object({ Easy: z.number().min(0).max(100), Moderate: z.number().min(0).max(100), Challenging: z.number().min(0).max(100) }).nullable().optional() });
