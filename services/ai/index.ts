import { z } from "zod";
import { groqJSON, type GroqOpts } from "./groq"; import { geminiJSON } from "./gemini";
import { AIUsageLog } from "@/models";

type Provider = { name: "gemini" | "groq"; key: string; call: <T>(o: GroqOpts<T>) => Promise<T> };
const PROVIDERS: Provider[] = [{ name: "gemini", key: "GEMINI_API_KEY", call: geminiJSON }, { name: "groq", key: "GROQ_API_KEY", call: groqJSON }];
// A provider that just failed completely is skipped for a short while, so the next calls go straight to the other one.
const downUntil = new Map<string, number>();
const OUTAGE = /busy|overloaded|unavailable|rate|429|5\d\d|timed? ?out|abort|fetch failed|ECONN/i;

/** Providers in order: AI_PROVIDER first (Gemini by default), then the other one as a fallback. Only providers with a key are used. */
function chain(): Provider[] {
  const first = process.env.AI_PROVIDER === "groq" ? "groq" : "gemini";
  const ordered = [...PROVIDERS].sort((a, b) => Number(b.name === first) - Number(a.name === first)).filter(p => process.env[p.key]);
  const up = ordered.filter(p => (downUntil.get(p.name) ?? 0) < Date.now());
  return up.length ? up : ordered;
}

export async function ai<T>(userId: string, purpose: string, o: { system: string; prompt: string; schema: z.ZodType<T>; timeoutMs?: number; retries?: number; maxOutputTokens?: number; effort?: "low" | "medium" | "high" }): Promise<T> {
  const list = chain();
  if (!list.length) throw new Error("No AI provider is configured on the server (set GEMINI_API_KEY or GROQ_API_KEY)");
  const failures: string[] = []; let last: any;
  for (const [i, p] of list.entries()) {
    try {
      const out = await p.call({ ...o, onUsage: u => { AIUsageLog.create({ owner: userId, purpose, ok: true, ...u }).catch(() => {}); } });
      downUntil.delete(p.name); return out;
    } catch (e) {
      const msg = (e as Error).message; last = e;
      AIUsageLog.create({ owner: userId, purpose, ok: false, model: p.name, error: msg.slice(0, 300) }).catch(() => {});
      failures.push(`${p.name}: ${msg}`);
      if (i < list.length - 1) { if (OUTAGE.test(msg)) downUntil.set(p.name, Date.now() + 2 * 60_000); console.warn(`[ai] ${p.name} failed (${msg.slice(0, 120)}), trying ${list[i + 1].name}`); }
      else if (list.length === 1) throw e;
    }
  }
  throw Object.assign(new Error(`AI request failed on every provider. ${failures.join(" | ").slice(0, 400)}`), { truncated: !!last?.truncated, tooLarge: !!last?.tooLarge });
}
