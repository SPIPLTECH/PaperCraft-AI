import { z } from "zod";
/** Server-side only. Calls the Groq Responses API, parses JSON, validates against a zod schema, retries transient failures. */
export interface UsageLog { model: string; inputTokens: number; outputTokens: number; ms: number }
export async function groqJSON<T>(o: { system: string; prompt: string; schema: z.ZodType<T>; retries?: number; timeoutMs?: number; onUsage?: (u: UsageLog) => void }): Promise<T> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY is not configured on the server");
  const base = process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1";
  const model = process.env.GROQ_MODEL ?? "openai/gpt-oss-120b";
  const max = o.retries ?? 2; let last: unknown;
  for (let attempt = 0; attempt <= max; attempt++) {
    const t0 = Date.now(); const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), o.timeoutMs ?? 90_000);
    try {
      const res = await fetch(`${base}/responses`, {
        method: "POST", signal: ctl.signal, headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, instructions: `${o.system}\nReturn ONLY one valid JSON object. No markdown, no commentary.`, input: o.prompt }),
      });
      if (res.status === 429 || res.status >= 500) throw new Error(`Groq service returned ${res.status}`);
      if (!res.ok) throw Object.assign(new Error(`Groq error ${res.status}: ${(await res.text()).slice(0, 300)}`), { fatal: true });
      const data: any = await res.json();
      const text: string = data.output_text ?? (data.output ?? []).flatMap((x: any) => x.content ?? []).filter((c: any) => c.type === "output_text").map((c: any) => c.text).join("");
      o.onUsage?.({ model, inputTokens: data.usage?.input_tokens ?? 0, outputTokens: data.usage?.output_tokens ?? 0, ms: Date.now() - t0 });
      const a = text.indexOf("{"), b = text.lastIndexOf("}");
      if (a < 0 || b < a) throw new Error("Model did not return JSON");
      return o.schema.parse(JSON.parse(text.slice(a, b + 1)));
    } catch (e: any) {
      last = e; if (e?.fatal) break;
      await new Promise(r => setTimeout(r, 600 * 2 ** attempt));
    } finally { clearTimeout(timer); }
  }
  throw new Error(`AI request failed: ${(last as Error)?.message ?? "unknown error"}`);
}
