import { route, owned, ApiError } from "@/lib/api"; import { PaperTemplate } from "@/models"; import { saveFile } from "@/services/document/storage"; import { sniff, extractText } from "@/services/document/extract"; import { analyzeSample } from "@/services/ai/paperQualityService";
export const maxDuration = 120;
/** Upload a school's sample question paper; stores it and returns AI-suggested instructions and section structure for the teacher to review. */
export const POST = route(async (req, { params, userId }) => {
  const t: any = await owned(PaperTemplate, params.id, userId); const f = (await req.formData()).get("file"); if (!(f instanceof File)) throw new ApiError(400, "Choose a file");
  if (f.size > 10 * 1024 * 1024) throw new ApiError(400, "File must be under 10 MB"); const buf = Buffer.from(await f.arrayBuffer());
  let kind; try { kind = sniff(buf, f.type); } catch (e) { throw new ApiError(400, (e as Error).message); }
  const st = await saveFile(buf, f.name, f.type); t.sampleKey = st.key; t.sampleUrl = st.url; t.sampleName = f.name.slice(0, 200); await t.save();
  let suggestion = null, note = "";
  try { const { pages } = await extractText(buf, kind, "english"); suggestion = await analyzeSample(userId, pages.map(p => p.text).join("\n").slice(0, 14000)); } catch (e) { note = (e as Error).message; }
  return { template: t, suggestion, note };
}, { rate: { name: "sample", max: 20, windowMs: 3600_000 } });
