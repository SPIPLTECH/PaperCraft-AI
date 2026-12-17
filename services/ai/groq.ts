import { z } from "zod";
/** Server-side only. Calls the Groq Responses API, parses JSON, validates against a zod schema, retries transient failures. */
export interface UsageLog { model: string; inputTokens: number; outputTokens: number; ms: number }
export interface GroqOpts<T> { system: string; prompt: string; schema: z.ZodType<T>; retries?: number; timeoutMs?: number; maxOutputTokens?: number; effort?: "low" | "medium" | "high"; onUsage?: (u: UsageLog) => void }

// Set once if the endpoint rejects the optional output/reasoning parameters, so later calls omit them.
let plainBody = false;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Seconds Groq asks us to wait on a rate limit: the retry-after header, or "try again in 7.5s" / "in 1m2s" in the body. */
function retryAfterMs(res: Response, body: string): number {
  const h = Number(res.headers.get("retry-after")); if (h > 0) return h * 1000;
  const m = /try again in (?:(\d+)m)?([\d.]+)s/i.exec(body); if (m) return (Number(m[1] ?? 0) * 60 + Number(m[2])) * 1000;
  return 0;
}

export async function groqJSON<T>(o: GroqOpts<T>): Promise<T> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY is not configured on the server");
  const base = process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1";
  const model = process.env.GROQ_MODEL ?? "openai/gpt-oss-120b";
  const max = o.retries ?? 2; let last: unknown; let rateWaits = 0;
  for (let attempt = 0; attempt <= max; attempt++) {
    const t0 = Date.now(); const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), o.timeoutMs ?? 90_000);
    try {
      const res = await fetch(`${base}/responses`, {
        method: "POST", signal: ctl.signal, headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model, instructions: `${o.system}\nReturn ONLY one valid JSON object. No markdown, no commentary.`, input: o.prompt,
          ...(plainBody ? {} : { max_output_tokens: o.maxOutputTokens ?? 4000 }),
          // Reasoning models spend output tokens on thinking; keep it bounded so the JSON itself is not cut off.
          ...(!plainBody && /gpt-oss/i.test(model) ? { reasoning: { effort: o.effort ?? "medium" } } : {}),
        }),
      });
      if (res.status === 429) {
        // Per-minute token limit: wait as long as Groq asks (bounded), without using up a normal retry.
        const body = await res.text(); const wait = Math.min(Math.max(retryAfterMs(res, body), 2000), 30_000);
        if (rateWaits++ < 4) { attempt--; await sleep(wait + 250); continue; }
        throw new Error("Groq rate limit reached (tokens per minute). Please wait a minute and try again.");
      }
      if (res.status === 413) throw Object.assign(new Error(`Groq error 413: request too large for the account's per-minute token limit`), { fatal: true, tooLarge: true });
      if (res.status >= 500) throw new Error(`Groq service returned ${res.status}`);
      if (!res.ok) { const body = await res.text(); if (res.status === 400 && !plainBody && /reasoning|max_output_tokens/i.test(body)) { plainBody = true; attempt--; continue; } throw Object.assign(new Error(`Groq error ${res.status}: ${body.slice(0, 300)}`), { fatal: true }); }
      const data: any = await res.json();
      const text: string = data.output_text ?? (data.output ?? []).flatMap((x: any) => x.content ?? []).filter((c: any) => c.type === "output_text").map((c: any) => c.text).join("");
      if (data.status === "incomplete") throw Object.assign(new Error(`AI reply was cut off (${data.incomplete_details?.reason ?? "output limit"})`), { fatal: true, truncated: true });
      o.onUsage?.({ model, inputTokens: data.usage?.input_tokens ?? 0, outputTokens: data.usage?.output_tokens ?? 0, ms: Date.now() - t0 });
      const a = text.indexOf("{"), b = text.lastIndexOf("}");
      if (a < 0 || b < a) throw new Error("Model did not return JSON");
      return o.schema.parse(JSON.parse(text.slice(a, b + 1)));
    } catch (e: any) {
      last = e; if (e?.fatal) break;
      await sleep(1500 * 2 ** attempt);
    } finally { clearTimeout(timer); }
  }
  const err = last as any; throw Object.assign(new Error(`AI request failed: ${err?.message ?? "unknown error"}`), { tooLarge: !!err?.tooLarge, truncated: !!err?.truncated });
}
