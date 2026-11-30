import { SourceChunk } from "@/models";
export interface Hit { id: string; i: number; page?: number; text: string }
/** Retrieves the chunks of an approved source most relevant to a query (Mongo text index); falls back to the document start. */
export async function retrieve(sourceId: string, query: string, k: number): Promise<Hit[]> {
  const words = query.replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(w => w.length > 2).slice(0, 12);
  let docs: any[] = [];
  if (words.length) docs = await SourceChunk.find({ source: sourceId, $text: { $search: words.join(" ") } }, { score: { $meta: "textScore" } }).sort({ score: { $meta: "textScore" } }).limit(k).lean();
  if (!docs.length) docs = await SourceChunk.find({ source: sourceId }).sort({ i: 1 }).limit(Math.min(k, 3)).lean();
  return docs.map(d => ({ id: String(d._id), i: d.i, page: d.page ?? undefined, text: d.text }));
}
