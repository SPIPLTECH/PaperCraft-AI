import { z } from "zod";
import { ai } from "./index";
import { SYSTEM_TEACHER, syllabusPrompt } from "./prompts";
import type { ChapterT } from "@/types";
const Out = z.object({ chapters: z.array(z.object({ name: z.string().min(1), topics: z.array(z.object({ name: z.string(), subtopics: z.array(z.string()).nullish().transform(v => v ?? []) })).nullish().transform(v => v ?? []), learningOutcomes: z.array(z.string()).nullish().transform(v => v ?? []) })) });

/** Builds a bounded text sample: document start plus heading-like lines from the whole document. */
export function sampleForExtraction(full: string, cap = 24000): string {
  if (full.length <= cap) return full;
  const head = full.slice(0, 7000);
  const lines = full.slice(7000).split(/(?<=[.:])\s+|\n/).filter(l => l.length < 90 && /^(chapter|unit|lesson|अध्याय|प्रकरण|पाठ|\d{1,2}[.)]\s+\p{Lu})/iu.test(l.trim()));
  return (head + "\n...\n" + lines.join("\n")).slice(0, cap);
}
export async function extractChapters(userId: string, text: string, board: string, kind: string): Promise<ChapterT[]> {
  const out = await ai(userId, "chapter_extraction", { system: SYSTEM_TEACHER(board), prompt: syllabusPrompt(sampleForExtraction(text), kind), schema: Out, timeoutMs: 120_000 });
  return out.chapters;
}
