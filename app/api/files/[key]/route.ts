import { NextResponse } from "next/server"; import { route, ApiError } from "@/lib/api"; import { School, AcademicSource } from "@/models"; import { readLocal } from "@/services/document/storage";
const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", txt: "text/plain" };
export const GET = route(async (_r, { params, userId }) => {
  const key = params.key;
  if (!(await School.exists({ owner: userId, logoKey: key })) && !(await AcademicSource.exists({ owner: userId, fileKey: key }))) throw new ApiError(404, "Not found");
  const buf = await readLocal(key);
  return new NextResponse(new Uint8Array(buf), { headers: { "Content-Type": MIME[key.split(".").pop() ?? ""] ?? "application/octet-stream", "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" } });
});
