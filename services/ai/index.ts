import { z } from "zod";
import { groqJSON } from "./groq"; import { geminiJSON } from "./gemini";
import { AIUsageLog } from "@/models";
export async function ai<T>(userId: string, purpose: string, o: { system: string; prompt: string; schema: z.ZodType<T>; timeoutMs?: number; retries?: number; maxOutputTokens?: number; effort?: "low" | "medium" | "high" }): Promise<T> {
  // Gemini is the AI provider; set AI_PROVIDER=groq to switch back to the Groq (gpt-oss) client.
  const call = process.env.AI_PROVIDER === "groq" ? groqJSON : geminiJSON;
  try { return await call({ ...o, onUsage: u => { AIUsageLog.create({ owner: userId, purpose, ok: true, ...u }).catch(() => {}); } }); }
  catch (e) { AIUsageLog.create({ owner: userId, purpose, ok: false, error: (e as Error).message.slice(0, 300) }).catch(() => {}); throw e; }
}
