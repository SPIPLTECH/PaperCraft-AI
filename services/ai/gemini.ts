import type { GroqOpts } from "./groq";
/**
 * Server-side only. Calls the Gemini Interactions API, parses JSON, validates against a zod schema.
 * When the main model is overloaded or rate-limited it retries, then falls back to GEMINI_FALLBACK_MODEL.
 */
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
// When the main model reports it is overloaded, skip it for a few minutes instead of waiting on it for every call.
const busyUntil = new Map<string, number>();
const BUSY = /service_unavailable|unavailable|resource_exhausted|rate_limit|overloaded|high demand/i;

export async function geminiJSON<T>(o: GroqOpts<T>): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not configured on the server");
  const base = process.env.GEMINI_BASE_URL ?? "https://generativelanguage.googleapis.com/v1beta";
  const primary = process.env.GEMINI_MODEL ?? "gemini-4-hydrogen";
  const fallback = process.env.GEMINI_FALLBACK_MODEL ?? "gemini-3-flash-preview";
  const all = [...new Set([primary, fallback].filter(Boolean))];
  const models = all.filter((m, i) => i === all.length - 1 || (busyUntil.get(m) ?? 0) < Date.now());
  let last: any;
  for (const model of models) {
    const tries = (o.retries ?? 2) + 1;
    for (let attempt = 0; attempt < tries; attempt++) {
      const t0 = Date.now(); const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), o.timeoutMs ?? 120_000);
      try {
        const res = await fetch(`${base}/interactions`, {
          method: "POST", signal: ctl.signal, headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
          body: JSON.stringify({ model, system_instruction: `${o.system}\nReturn ONLY one valid JSON object. No markdown, no commentary.`, input: o.prompt, generation_config: { max_output_tokens: Math.max(o.maxOutputTokens ?? 8000, 8000) } }),
        });
        const raw = await res.text(); let data: any = {}; try { data = JSON.parse(raw); } catch { /* non-JSON error page */ }
        if (!res.ok || data.error) {
          const msg = `${data.error?.code ?? res.status}: ${data.error?.message ?? raw.slice(0, 200)}`;
          if (res.status === 429 || res.status >= 500 || BUSY.test(msg)) throw Object.assign(new Error(`Gemini ${model} busy (${msg.slice(0, 160)})`), { busy: true });
          if (res.status === 404 || data.error?.code === "not_found") throw Object.assign(new Error(`Gemini model ${model} not available: ${msg.slice(0, 200)}`), { nextModel: true });
          throw Object.assign(new Error(`AI error ${res.status}: ${msg.slice(0, 300)}`), { fatal: true });
        }
        const text: string = (data.steps ?? []).filter((s: any) => s.type === "model_output").flatMap((s: any) => s.content ?? []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("");
        if (data.status && data.status !== "completed") throw Object.assign(new Error(`AI reply was not completed (${data.status})`), { truncated: true });
        o.onUsage?.({ model, inputTokens: data.usage?.total_input_tokens ?? 0, outputTokens: (data.usage?.total_output_tokens ?? 0) + (data.usage?.total_thought_tokens ?? 0), ms: Date.now() - t0 });
        const a = text.indexOf("{"), b = text.lastIndexOf("}");
        if (a < 0 || b < a) throw new Error("Model did not return JSON");
        return o.schema.parse(JSON.parse(text.slice(a, b + 1)));
      } catch (e: any) {
        last = e;
        if (e?.fatal) throw Object.assign(new Error(`AI request failed: ${e.message}`), { fatal: true });
        if (e?.nextModel) break;
        // A busy primary model gets one quick retry, then we move to the fallback rather than waiting minutes.
        if (e?.busy && model !== models[models.length - 1]) { busyUntil.set(model, Date.now() + 5 * 60_000); break; }
        await sleep((e?.busy ? 3000 : 1500) * 2 ** attempt);
      } finally { clearTimeout(timer); }
    }
  }
  throw Object.assign(new Error(`AI request failed: ${last?.message ?? "unknown error"}`), { truncated: !!last?.truncated });
}
