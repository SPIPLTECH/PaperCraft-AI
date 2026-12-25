import { z } from "zod";
import { ai } from "./index";
import { SYSTEM_TEACHER, syllabusPrompt } from "./prompts";
import type { ChapterT } from "@/types";

// Lenient: models vary the shape (topics as plain strings, "title" instead of "name", "units" instead of "chapters").
const txt = z.union([z.string(), z.number()]).transform(v => String(v).trim());
const Topic = z.union([txt.transform(name => ({ name, subtopics: [] as string[] })), z.object({ name: txt.optional(), title: txt.optional(), topic: txt.optional(), subtopics: z.array(txt).nullish().catch(null) }).transform(t => ({ name: t.name || t.title || t.topic || "", subtopics: t.subtopics ?? [] }))]);
const Chapter = z.object({ name: txt.optional(), title: txt.optional(), chapter: txt.optional(), topics: z.array(Topic.catch({ name: "", subtopics: [] })).nullish().catch(null), learningOutcomes: z.array(txt).nullish().catch(null) })
  .transform(c => ({ name: c.name || c.title || c.chapter || "", topics: (c.topics ?? []).filter(t => t.name), learningOutcomes: (c.learningOutcomes ?? []).filter(Boolean) }));
const Out = z.object({ chapters: z.array(z.unknown()).optional(), units: z.array(z.unknown()).optional(), lessons: z.array(z.unknown()).optional() }).passthrough();

/** Builds a bounded text sample: document start plus heading-like lines from the whole document. */
// ~10k characters ≈ 3k tokens: with the reply this stays inside an 8k tokens-per-minute Groq plan.
export function sampleForExtraction(full: string, cap = 10000): string {
  if (full.length <= cap) return full;
  const headLen = Math.round(cap * 0.45); const head = full.slice(0, headLen);
  // Heading-like lines: "Chapter 3 …", "Unit II …", "4. Light", and table-of-contents lines such as "5 Apache Spark 19".
  // Split on line breaks and sentence ends only, so "Chapter 2: Periodic Classification" keeps its title; repeated lines are kept once.
  const lines = [...new Set(full.slice(headLen).split(/(?<=[.;])\s+|\n/).map(l => l.trim()).filter(l => l.length < 90 && /^(chapter|unit|lesson|अध्याय|प्रकरण|पाठ|\d{1,2}[.)]?\s+\p{Lu})/iu.test(l)))];
  return (head + "\n...\n" + lines.join("\n")).slice(0, cap);
}

// Title stops before the next heading keyword, a page number or punctuation, so one heading never swallows the next.
const HEAD = /(?:^|[\s.:;|])(chapter|unit|lesson|अध्याय|प्रकरण|पाठ)\s*(?:no\.?|क्र\.?)?\s*[-:.]?\s*(\d{1,2}|[ivx]{1,5}|[०-९]{1,2})\s*[-:.)–—]?\s*([^\n.:;|]{3,70}?)(?=\s+(?:chapter|unit|lesson|अध्याय|प्रकरण|पाठ)|\s+(?:page|pg\.?)?\s*\d{1,3}(?:\s|$)|[\n.:;|]|$)/giu;
/** Fallback when the AI finds nothing: "Chapter 3: Force and Motion", "Unit II – Cells", "पाठ ३ ..." headings, in order of first appearance. */
export function headingChapters(full: string): ChapterT[] {
  const seen = new Map<string, string>();
  for (const m of full.matchAll(HEAD)) {
    const key = `${m[1].toLowerCase()}-${m[2].toLowerCase()}`; if (seen.has(key)) continue;
    const title = m[3].replace(/\s+/g, " ").replace(/\b(page|pg)\b.*$/i, "").trim().split(" ").slice(0, 8).join(" ");
    if (title.length >= 3 && /\p{L}/u.test(title) && !/^[a-z]/.test(title)) seen.set(key, `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}: ${title}`);
  }
  return [...seen.values()].slice(0, 40).map(name => ({ name, topics: [], learningOutcomes: [] }));
}

export function clean(raw: unknown[]): ChapterT[] {
  const out: ChapterT[] = []; const names = new Set<string>();
  for (const r of raw) { const p = Chapter.safeParse(r); if (!p.success) continue; const c = p.data; const k = c.name.toLowerCase(); if (c.name.length < 2 || names.has(k)) continue; names.add(k); out.push(c); }
  return out;
}

/**
 * Identifies chapters with AI. Tries a headings-focused sample first, then the plain document start,
 * and finally falls back to chapter headings found in the text, so a readable document rarely ends with zero chapters.
 */
export async function extractChapters(userId: string, text: string, board: string, kind: string): Promise<ChapterT[]> {
  // Progressively smaller samples: a "too large" or cut-off reply moves on to the next one instead of failing.
  // Gemini takes a large sample; the smaller ones suit the Groq fallback's per-minute token limit.
  const samples = [sampleForExtraction(text, 40000), sampleForExtraction(text, 10000), text.slice(0, 8000), sampleForExtraction(text, 5000)].filter((s, i, a) => s.trim().length > 0 && a.indexOf(s) === i);
  let lastErr: Error | null = null;
  for (const sample of samples) {
    try {
      const out = await ai(userId, "chapter_extraction", { system: SYSTEM_TEACHER(board), prompt: syllabusPrompt(sample, kind), schema: Out, timeoutMs: 75_000, retries: 1, effort: "low", maxOutputTokens: 3500 });
      const chapters = clean((out.chapters ?? out.units ?? out.lessons ?? []) as unknown[]);
      // Clear "Chapter N: …" headings in the text win when the AI clearly missed chapters (long books, partial samples).
      const found = headingChapters(text);
      if (found.length >= 3 && found.length >= chapters.length + 2) return found;
      if (chapters.length) return chapters;
    } catch (e) { lastErr = e as Error; if (/not configured|(?:Groq|AI) error 40[013]/.test(lastErr.message)) throw lastErr; }
  }
  const found = headingChapters(text); if (found.length) return found;
  if (lastErr) throw lastErr;
  return [];
}
