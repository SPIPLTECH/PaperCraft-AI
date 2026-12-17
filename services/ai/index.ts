import { z } from "zod";
import { groqJSON } from "./groq";
import { AIUsageLog } from "@/models";
export async function ai<T>(userId: string, purpose: string, o: { system: string; prompt: string; schema: z.ZodType<T>; timeoutMs?: number; retries?: number }): Promise<T> {
  try { return await groqJSON({ ...o, onUsage: u => { AIUsageLog.create({ owner: userId, purpose, ok: true, ...u }).catch(() => {}); } }); }
  catch (e) { AIUsageLog.create({ owner: userId, purpose, ok: false, error: (e as Error).message.slice(0, 300) }).catch(() => {}); throw e; }
}
