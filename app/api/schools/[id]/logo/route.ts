import { route, owned, ApiError } from "@/lib/api"; import { School } from "@/models"; import { saveFile } from "@/services/document/storage"; import { sniff } from "@/services/document/extract";
export const POST = route(async (req, { params, userId }) => {
  const s: any = await owned(School, params.id, userId);
  const f = (await req.formData()).get("file"); if (!(f instanceof File)) throw new ApiError(400, "No file");
  if (f.size > 2 * 1024 * 1024) throw new ApiError(400, "Logo must be under 2 MB");
  const buf = Buffer.from(await f.arrayBuffer());
  try { if (sniff(buf, f.type) !== "image") throw new Error(); } catch { throw new ApiError(400, "Logo must be a PNG or JPG image"); }
  const st = await saveFile(buf, f.name, f.type); s.logoKey = st.key; s.logoUrl = st.url; await s.save(); return { school: s };
});
