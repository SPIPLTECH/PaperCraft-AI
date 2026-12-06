import type { Difficulty, Bloom, Lang } from "@/lib/constants";
export interface BlueprintRow { id: string; type: string; label?: string; count: number; attempt: number; marksEach: number; orAlternatives?: boolean }
export interface ChapterSel { name: string; marks: number; selected: boolean; topics: string[]; outcomes?: string[] }
export interface Exam {
  _id: string; school: string; source?: string | null; name: string; standard: string; subject: string; date?: string; academicYear: string; season?: string;
  durationMin: number; maxMarks: number; passingMarks: number; printPassing: boolean;
  paperLanguage: Lang; keyLanguage: Lang; examMode: string; sets: string[]; instructions: string[];
  mode: "quick" | "custom" | "advanced"; setMode: "shuffle" | "equivalent"; bloomShares: Record<Bloom, number>; competency: boolean; scope: "all" | "chapters" | "topics"; chapters: ChapterSel[]; rows: BlueprintRow[];
  difficultyShares: Record<Difficulty, number>; timeOverrideMin?: number | null; answerSpace: boolean; layout: "standard" | "compact";
  status: "draft" | "final" | "archived"; createdAt: string; updatedAt: string;
}
export interface Question {
  _id: string; exam: string; rowId: string; order: number; type: string; text: string; options: string[]; pairs: { left: string; right: string }[];
  answer: string; altAnswers: string[]; explanation: string; marking: { step: string; marks: number }[];
  marks: number; difficulty: Difficulty; bloom: Bloom; chapter: string; topic: string;
  sourceRef?: { document: string; page?: number | null } | null; setLabel: string; locked: boolean; edited: boolean; fromBank?: boolean;
}
export interface SchoolT { _id: string; name: string; logoUrl?: string; address?: string; teacherName?: string; principalName?: string; principalDesignation?: string; contactNo?: string; email?: string; academicYear?: string; board: string; medium: string; standard?: string; subject?: string; paperFormat: { layout: "standard" | "compact"; instructions: string[]; answerSpace: boolean } }
export interface ChapterT { name: string; topics: { name: string; subtopics: string[] }[]; learningOutcomes: string[] }
export interface SourceT { _id: string; title: string; kind: string; board?: string; standard?: string; subject?: string; language?: string; fileName?: string; fileUrl?: string; pageCount?: number; charCount?: number; status: string; error?: string; chapters: ChapterT[]; approved: boolean; createdAt: string }
export interface Issue { level: "error" | "warning" | "info"; code: string; message: string; questionId?: string }
export interface BankQ { _id: string; text: string; type: string; options: string[]; pairs: { left: string; right: string }[]; answer: string; altAnswers: string[]; explanation: string; marking: { step: string; marks: number }[]; board?: string; standard?: string; subject?: string; chapter?: string; topic?: string; marks: number; difficulty: Difficulty; bloom: Bloom; source?: string; usage: { exam: string; name: string; at: string }[]; createdAt: string }
export interface TemplateT { _id: string; name: string; school?: string | null; layout: "standard" | "compact"; answerSpace: boolean; instructions: string[]; rows: BlueprintRow[]; standard?: string; subject?: string; season?: string; durationMin?: number | null; maxMarks?: number | null; passingMarks?: number | null; difficultyShares?: Record<Difficulty, number> | null; sampleName?: string; sampleUrl?: string }
