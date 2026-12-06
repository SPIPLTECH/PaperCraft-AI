import type { Exam, Issue, Question, SchoolT } from "@/types"; import type { Quota } from "@/components/QuotaNote";
export interface WS {
  exam: Exam; school: SchoolT | null; source: { _id: string; title: string; chapters: { name: string; topics: { name: string }[]; learningOutcomes?: string[] }[]; approved: boolean } | null;
  questions: Question[]; setQuestions: (q: Question[] | ((p: Question[]) => Question[])) => void; patch: (p: Partial<Exam>) => void; flush: () => Promise<void>; reload: () => Promise<void>;
  issues: Issue[]; aiIssues: Issue[]; setAiIssues: (i: Issue[]) => void; activeSet: string; setActiveSet: (s: string) => void; goTab: (t: "blueprint" | "questions" | "checks") => void;
  quota: Quota | null; setQuota: (q: Quota) => void;
}
