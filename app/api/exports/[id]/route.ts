import { NextResponse } from "next/server"; import { route, owned, ApiError } from "@/lib/api"; import { Examination, Question, School } from "@/models";
import { buildPaper, type DocKind } from "@/lib/paper"; import { toJSON } from "@/services/question/context"; import { renderPdf } from "@/services/export/pdf"; import { renderDocx } from "@/services/export/docx"; import { fetchBytes } from "@/services/document/storage"; import { prepareLogo } from "@/services/export/logo";
export const maxDuration = 60;
export const GET = route(async (req, { params, userId }) => {
  const u = req.nextUrl.searchParams; const doc = (u.get("doc") ?? "paper") as DocKind; const format = u.get("format") === "docx" ? "docx" : "pdf";
  if (!["paper", "key", "scheme"].includes(doc)) throw new ApiError(400, "Invalid document type");
  const e: any = await owned(Examination, params.id, userId); const ej = toJSON(e); const set = u.get("set") ?? ej.sets[0];
  if (!ej.sets.includes(set)) throw new ApiError(400, "Unknown paper set");
  const qs = toJSON({ q: await Question.find({ exam: e._id }).sort({ order: 1 }).lean() }).q; if (!qs.length) throw new ApiError(400, "Generate questions before exporting");
  const school: any = await School.findById(e.school).lean(); const sj = school ? toJSON(school) : null;
  const d = buildPaper(ej, sj, qs, set, doc); const logo = sj?.logoUrl ? await prepareLogo(await fetchBytes(sj.logoUrl)) : null;
  const buf = format === "pdf" ? await renderPdf(d, logo) : await renderDocx(d, logo);
  const name = `${ej.name}-${doc === "paper" ? "question-paper" : doc === "key" ? "answer-key" : "marking-scheme"}${ej.sets.length > 1 ? "-set-" + set : ""}`.replace(/[^\p{L}\p{N}-]+/gu, "_");
  return new NextResponse(new Uint8Array(buf), { headers: { "Content-Type": format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}.${format}` } });
});
