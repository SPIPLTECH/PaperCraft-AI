import { ApiError } from "./api";
import { DailyUsage, User } from "@/models";

/** Paper-generation requests a teacher may make per day. Counter resets at midnight India time. */
export const DAILY_PAPER_LIMIT = Math.max(1, Number(process.env.DAILY_PAPER_LIMIT) || 5);
const TZ = "Asia/Kolkata", TZ_OFFSET_MIN = 330;
export const dayKey = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
function nextReset(day: string) { const [y, m, d] = day.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + 1) - TZ_OFFSET_MIN * 60_000); }

export interface Quota { used: number; limit: number; remaining: number; resetsAt: string; unlimited: boolean }
const isAdmin = async (userId: string) => ((await User.findById(userId).select("role").lean()) as any)?.role === "admin";

export async function quotaStatus(userId: string): Promise<Quota> {
  const day = dayKey(); const resetsAt = nextReset(day).toISOString();
  if (await isAdmin(userId)) return { used: 0, limit: DAILY_PAPER_LIMIT, remaining: DAILY_PAPER_LIMIT, resetsAt, unlimited: true };
  const u: any = await DailyUsage.findOne({ owner: userId, day }).lean(); const used = u?.papers ?? 0;
  return { used, limit: DAILY_PAPER_LIMIT, remaining: Math.max(0, DAILY_PAPER_LIMIT - used), resetsAt, unlimited: false };
}

/** Atomically takes one paper-generation slot for today. Returns a refund function for requests that produced nothing. */
export async function consumePaper(userId: string): Promise<() => Promise<void>> {
  if (await isAdmin(userId)) return async () => {};
  const day = dayKey();
  try { await DailyUsage.updateOne({ owner: userId, day }, { $setOnInsert: { papers: 0 } }, { upsert: true }); } catch (e: any) { if (e?.code !== 11000) throw e; }
  const got = await DailyUsage.findOneAndUpdate({ owner: userId, day, papers: { $lt: DAILY_PAPER_LIMIT } }, { $inc: { papers: 1 } }, { new: true });
  if (!got) throw new ApiError(429, `Daily limit reached: you can generate ${DAILY_PAPER_LIMIT} question papers per day. The limit resets at midnight.`, { quota: await quotaStatus(userId) });
  let refunded = false;
  return async () => { if (refunded) return; refunded = true; await DailyUsage.updateOne({ owner: userId, day, papers: { $gt: 0 } }, { $inc: { papers: -1 } }); };
}
