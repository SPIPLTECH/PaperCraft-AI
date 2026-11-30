import { route } from "@/lib/api"; import { AIUsageLog, User } from "@/models";
const agg = (match: object) => AIUsageLog.aggregate([{ $match: match }, { $group: { _id: "$purpose", calls: { $sum: 1 }, failed: { $sum: { $cond: ["$ok", 0, 1] } }, inTok: { $sum: { $ifNull: ["$inputTokens", 0] } }, outTok: { $sum: { $ifNull: ["$outputTokens", 0] } } } }, { $sort: { calls: -1 } }]);
export const GET = route(async (_r, { userId }) => {
  const me: any = await User.findById(userId).select("role").lean(); const mine = await agg({ owner: (await User.findById(userId).select("_id").lean())?._id });
  let users: any[] | undefined;
  if (me?.role === "admin") users = await AIUsageLog.aggregate([{ $group: { _id: "$owner", calls: { $sum: 1 }, failed: { $sum: { $cond: ["$ok", 0, 1] } }, tokens: { $sum: { $add: [{ $ifNull: ["$inputTokens", 0] }, { $ifNull: ["$outputTokens", 0] }] } } } }, { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "u" } }, { $project: { calls: 1, failed: 1, tokens: 1, name: { $arrayElemAt: ["$u.name", 0] }, email: { $arrayElemAt: ["$u.email", 0] } } }, { $sort: { calls: -1 } }, { $limit: 100 }]);
  return { mine, users, isAdmin: me?.role === "admin" };
});
