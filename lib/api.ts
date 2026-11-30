import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import mongoose from "mongoose";
import { connectDB } from "./mongodb";
import { getSessionUserId } from "./auth";

export class ApiError extends Error { constructor(public status: number, message: string, public extra?: object) { super(message); } }
const hits = new Map<string, number[]>();
function limit(key: string, max: number, windowMs: number) {
  const now = Date.now(); const arr = (hits.get(key) ?? []).filter(t => now - t < windowMs);
  if (arr.length >= max) throw new ApiError(429, "Too many requests. Please wait a moment and try again.");
  arr.push(now); hits.set(key, arr);
}
export interface Ctx { params: Record<string, string>; userId: string }
type Opts = { auth?: boolean; rate?: { name: string; max: number; windowMs: number } };
export function route(fn: (req: NextRequest, ctx: Ctx) => Promise<unknown>, opts: Opts = {}) {
  return async (req: NextRequest, c: { params: Record<string, string> }) => {
    try {
      await connectDB();
      const userId = opts.auth === false ? "" : (await getSessionUserId()) ?? "";
      if (opts.auth !== false && !userId) throw new ApiError(401, "Unauthorized");
      if (opts.rate) limit(`${opts.rate.name}:${userId || req.headers.get("x-forwarded-for") || "anon"}`, opts.rate.max, opts.rate.windowMs);
      const out = await fn(req, { params: c.params, userId });
      return out instanceof Response ? out : NextResponse.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof ApiError) return NextResponse.json({ error: e.message, ...e.extra }, { status: e.status });
      if (e instanceof ZodError) return NextResponse.json({ error: e.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; ") }, { status: 400 });
      console.error("[api]", req.method, req.nextUrl.pathname, e);
      return NextResponse.json({ error: (e as Error).message || "Internal error" }, { status: 500 });
    }
  };
}
export const oid = (id: string) => { if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "Not found"); return new mongoose.Types.ObjectId(id); };
export async function owned<T>(model: mongoose.Model<any>, id: string, userId: string): Promise<T> {
  const d = await model.findOne({ _id: oid(id), owner: userId });
  if (!d) throw new ApiError(404, "Not found");
  return d as T;
}
