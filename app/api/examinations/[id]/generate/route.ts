import { z } from "zod"; import { route, owned, ApiError } from "@/lib/api"; import { Examination, Question, QuestionBank } from "@/models";
import { notify } from "@/services/notify"; import { checkBlueprint } from "@/lib/blueprint"; import { planSlots, type Slot } from "@/lib/planner"; import { buildGenCtx, toJSON } from "@/services/question/context"; import { generateDrafts } from "@/services/ai/questionService";
import { consumePaper, quotaStatus } from "@/lib/quota"; import { saveToBank } from "@/services/question/bank"; import { School } from "@/models";
export const maxDuration = 300;
const B = z.object({ rowIds: z.array(z.string()).optional(), regenerate: z.boolean().default(false), bankPercent: z.number().min(0).max(100).default(0), avoidRecent: z.boolean().default(false) });
export const POST = route(async (req, { params, userId }) => {
  const started = Date.now();
  const e: any = await owned(Examination, params.id, userId); const b = B.parse(await req.json().catch(() => ({})));
  const rows = e.rows.map((r: any) => ({ id: r.id, type: r.type, label: r.label, count: r.count, attempt: r.attempt, marksEach: r.marksEach, orAlternatives: r.orAlternatives }));
  const bp = checkBlueprint(rows, e.maxMarks, e.passingMarks); if (!bp.valid) throw new ApiError(400, `Fix the blueprint first: ${bp.errors[0]}`);
  const chapters = e.chapters.filter((c: any) => c.selected).map((c: any) => ({ name: c.name, marks: c.marks }));
  if (!e.source) throw new ApiError(400, "Select an academic source for this examination. Questions are generated from your uploaded source material.");
  if (!chapters.length) throw new ApiError(400, "Select at least one chapter.");
  if (chapters.reduce((s: number, c: any) => s + c.marks, 0) !== e.maxMarks) throw new ApiError(400, "Chapter weightage must add up to the maximum marks.");
  const refund = await consumePaper(userId);
  try {
  const ctx = await buildGenCtx(userId, e);
  const plan = planSlots(rows, chapters, { Easy: e.difficultyShares.Easy, Moderate: e.difficultyShares.Moderate, Challenging: e.difficultyShares.Challenging }, e.mode === "advanced" ? { Remember: e.bloomShares.Remember, Understand: e.bloomShares.Understand, Apply: e.bloomShares.Apply, Analyse: e.bloomShares.Analyse, Evaluate: e.bloomShares.Evaluate, Create: e.bloomShares.Create } : undefined);
  const targetRows = rows.map((r: any, i: number) => ({ r, i })).filter(({ r }: any) => !b.rowIds || b.rowIds.includes(r.id));
  if (b.regenerate) await Question.deleteMany({ exam: e._id, owner: userId, setLabel: "A", locked: false, rowId: { $in: targetRows.map(({ r }: any) => r.id) } });
  const existing: any[] = await Question.find({ exam: e._id, setLabel: "A" }).lean(); const avoid = existing.map(q => q.text.slice(0, 120));
  let recentIds: any[] = [];
  if (b.avoidRecent) recentIds = (await Examination.find({ owner: userId, standard: e.standard, subject: e.subject, _id: { $ne: e._id }, status: "final" }).sort({ createdAt: -1 }).limit(3).select("_id").lean()).map((x: any) => x._id);
  let fromBank = 0, generated = 0, failed = 0; const errors: string[] = []; const fresh: any[] = []; const pending: { rest: Slot[]; order: number }[] = [];
  for (const { r, i } of targetRows) {
    const kept = existing.filter(q => q.rowId === r.id && (!b.regenerate || q.locked));
    let slots: Slot[] = [...plan[i]];
    for (const k of kept) { const j = slots.findIndex(s => s.chapter === k.chapter); slots.splice(j >= 0 ? j : slots.length - 1, 1); }
    slots = slots.slice(0, Math.max(0, r.count - kept.length)); if (!slots.length) continue;
    let order = Math.max(-1, ...existing.filter(q => q.rowId === r.id).map(q => q.order)) + 1; if (b.regenerate) order = Math.max(-1, ...kept.map(q => q.order)) + 1;
    const rest: Slot[] = [];
    if (b.bankPercent > 0) {
      let quota = Math.ceil((slots.length * b.bankPercent) / 100); const used = new Set<string>(avoid.map(a => a.toLowerCase()));
      for (const s of slots) {
        if (quota <= 0) { rest.push(s); continue; }
        const q: any = { owner: userId, standard: e.standard, subject: e.subject, type: s.type, marks: s.marks, chapter: s.chapter };
        if (recentIds.length) q["usage.exam"] = { $nin: recentIds };
        const cands: any[] = await QuestionBank.find(q).limit(20).lean(); const pick = cands.find(c => !used.has(c.text.slice(0, 120).toLowerCase()));
        if (!pick) { rest.push(s); continue; }
        used.add(pick.text.slice(0, 120).toLowerCase()); quota--; fromBank++;
        await Question.create({ owner: userId, exam: e._id, setLabel: "A", rowId: r.id, order: order++, type: pick.type, text: pick.text, options: pick.options, pairs: pick.pairs, answer: pick.answer, altAnswers: pick.altAnswers, explanation: pick.explanation, marking: pick.marking, marks: s.marks, difficulty: pick.difficulty ?? s.difficulty, bloom: s.bloom ?? pick.bloom ?? "Remember", chapter: s.chapter, topic: pick.topic ?? "", sourceRef: pick.source ? { document: pick.source } : undefined, fromBank: true, bankId: pick._id });
      }
    } else rest.push(...slots);
    if (rest.length) pending.push({ rest, order });
  }
  // Every section is generated in one pass so batches can run in parallel; stop early enough to save what finished.
  const all = pending.flatMap(p => p.rest);
  if (all.length) {
    const { drafts, errors: errs } = await generateDrafts(ctx, all, { avoid, deadline: started + 250_000 }); errors.push(...errs);
    let k = 0;
    for (const p of pending) {
      let order = p.order;
      for (let j = 0; j < p.rest.length; j++) { const d = drafts[k++]; if (!d) { failed++; continue; } fresh.push(await Question.create({ ...d, owner: userId, exam: e._id, setLabel: "A", order: order++ })); generated++; }
    }
  }
  if (!generated && !fromBank) await refund();
  if (fresh.length) { const school: any = await School.findById(e.school).select("board").lean(); await saveToBank(userId, e, fresh, { recordUsage: false, board: school?.board }).catch(x => console.error("[bank]", x)); }
  await notify(userId, "Questions generated", `${e.name}: ${generated} generated${fromBank ? `, ${fromBank} from bank` : ""}${failed ? `, ${failed} failed` : ""}`, `/exams/${e._id}`);
  const questions = await Question.find({ exam: e._id, owner: userId }).sort({ order: 1 }).lean();
  return { generated, fromBank, failed, savedToBank: fresh.length, errors: errors.slice(0, 5), noSourceText: !ctx.source?.hasText, questions: toJSON({ questions }).questions, quota: await quotaStatus(userId) };
  } catch (x) { await refund(); throw x; }
}, { rate: { name: "generate", max: 20, windowMs: 3600_000 } });
