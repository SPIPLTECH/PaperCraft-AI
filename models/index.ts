import mongoose, { Schema, model, models } from "mongoose";
const S = (def: any, opts?: any): Schema<any> => new Schema<any>(def, opts);
const T = { timestamps: true } as const;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const M = (name: string, s: Schema<any>): any => models[name] || model(name, s);
const ObjId = Schema.Types.ObjectId;

export const User = M("User", S({
  name: { type: String, required: true, trim: true }, email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true }, role: { type: String, enum: ["teacher", "admin"], default: "teacher" },
}, T));

export const School = M("School", S({
  owner: { type: ObjId, ref: "User", required: true, index: true }, name: { type: String, required: true, trim: true },
  logoKey: String, logoUrl: String, address: String, teacherName: String, academicYear: String,
  principalName: String, principalDesignation: String, contactNo: String, email: String,
  board: { type: String, default: "Maharashtra State Board" }, medium: { type: String, default: "English" }, standard: String, subject: String,
  paperFormat: { layout: { type: String, enum: ["standard", "compact"], default: "standard" }, instructions: [String], answerSpace: { type: Boolean, default: false } },
}, T));

const ChapterS = S({ name: String, topics: [{ name: String, subtopics: [String], _id: false }], learningOutcomes: [String] }, { _id: false });
export const AcademicSource = M("AcademicSource", S({
  owner: { type: ObjId, ref: "User", required: true, index: true }, school: { type: ObjId, ref: "School" },
  title: { type: String, required: true }, kind: { type: String, enum: ["syllabus", "textbook", "chapter", "notes", "previous_paper", "question_bank", "manual"], default: "textbook" },
  board: String, standard: String, subject: String, language: { type: String, default: "english" },
  fileName: String, mime: String, fileKey: String, fileUrl: String, pageCount: Number, charCount: Number,
  status: { type: String, enum: ["uploaded", "extracted", "failed"], default: "uploaded" }, error: String,
  chapters: [ChapterS], approved: { type: Boolean, default: true },
}, T));

export const SourceChunk = M("SourceChunk", (() => {
  const s = S({ source: { type: ObjId, ref: "AcademicSource", required: true, index: true }, owner: { type: ObjId, required: true }, i: Number, page: Number, text: { type: String, required: true } });
  s.index({ text: "text" }, { default_language: "none" }); return s;
})());

const RowS = S({ id: String, type: String, label: String, count: Number, attempt: Number, marksEach: Number, orAlternatives: Boolean }, { _id: false });
export const Examination = M("Examination", (() => {
  const s = S({
    owner: { type: ObjId, ref: "User", required: true, index: true }, school: { type: ObjId, ref: "School", required: true }, source: { type: ObjId, ref: "AcademicSource" },
    name: { type: String, required: true }, standard: { type: String, required: true }, subject: { type: String, required: true }, date: String, academicYear: String, season: { type: String, default: "" },
    durationMin: { type: Number, default: 90 }, maxMarks: { type: Number, default: 40 }, passingMarks: { type: Number, default: 14 }, printPassing: { type: Boolean, default: false },
    paperLanguage: { type: String, default: "english" }, keyLanguage: { type: String, default: "english" }, examMode: { type: String, default: "Written" },
    sets: { type: [String], default: ["A"] }, instructions: [String],
    mode: { type: String, enum: ["quick", "custom", "advanced"], default: "custom" }, setMode: { type: String, enum: ["shuffle", "equivalent"], default: "shuffle" }, competency: { type: Boolean, default: false },
    bloomShares: { Remember: { type: Number, default: 25 }, Understand: { type: Number, default: 25 }, Apply: { type: Number, default: 20 }, Analyse: { type: Number, default: 15 }, Evaluate: { type: Number, default: 10 }, Create: { type: Number, default: 5 } }, scope: { type: String, enum: ["all", "chapters", "topics"], default: "chapters" },
    chapters: [S({ name: String, marks: Number, selected: Boolean, topics: [String], outcomes: [String] }, { _id: false })], rows: [RowS],
    difficultyShares: { Easy: { type: Number, default: 30 }, Moderate: { type: Number, default: 50 }, Challenging: { type: Number, default: 20 } },
    timeOverrideMin: Number, answerSpace: { type: Boolean, default: false }, layout: { type: String, default: "standard" },
    status: { type: String, enum: ["draft", "final", "archived"], default: "draft", index: true },
  }, T);
  s.index({ owner: 1, createdAt: -1 }); s.index({ owner: 1, name: "text" }); return s;
})());

export const Question = M("Question", (() => {
  const s = S({
    owner: { type: ObjId, required: true, index: true }, exam: { type: ObjId, ref: "Examination", required: true, index: true }, rowId: String, order: Number, setLabel: { type: String, default: "A" },
    type: String, text: { type: String, required: true }, options: [String], pairs: [S({ left: String, right: String }, { _id: false })],
    answer: { type: String, default: "" }, altAnswers: [String], explanation: { type: String, default: "" }, marking: [S({ step: String, marks: Number }, { _id: false })],
    marks: Number, difficulty: { type: String, default: "Moderate" }, bloom: { type: String, default: "Remember" }, chapter: { type: String, default: "" }, topic: { type: String, default: "" },
    sourceRef: { document: String, page: Number }, locked: { type: Boolean, default: false }, edited: { type: Boolean, default: false }, fromBank: { type: Boolean, default: false }, bankId: ObjId,
  }, T);
  s.index({ exam: 1, rowId: 1, order: 1 }); return s;
})());

export const QuestionBank = M("QuestionBank", (() => {
  const s = S({
    owner: { type: ObjId, required: true, index: true }, text: { type: String, required: true }, type: String, options: [String], pairs: [S({ left: String, right: String }, { _id: false })],
    answer: String, altAnswers: [String], explanation: String, marking: [S({ step: String, marks: Number }, { _id: false })],
    board: String, standard: String, subject: String, chapter: String, topic: String, marks: Number, difficulty: String, bloom: String, source: String,
    usage: [S({ exam: ObjId, name: String, at: Date }, { _id: false })], fingerprint: String,
  }, T);
  s.index({ owner: 1, standard: 1, subject: 1, type: 1 }); s.index({ owner: 1, fingerprint: 1 }); s.index({ text: "text", chapter: "text", topic: "text" }, { default_language: "none" }); return s;
})());

export const PasswordReset = M("PasswordReset", (() => { const s = S({ user: { type: ObjId, required: true, index: true }, tokenHash: { type: String, required: true, index: true }, expiresAt: { type: Date, required: true }, used: { type: Boolean, default: false }, attempts: { type: Number, default: 0 } }, T); s.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 }); return s; })());
export const Notification = M("Notification", S({ owner: { type: ObjId, required: true, index: true }, kind: { type: String, default: "info" }, title: { type: String, required: true }, body: String, href: String, read: { type: Boolean, default: false } }, T));
export const PaperTemplate = M("PaperTemplate", (() => { const s = S({ owner: { type: ObjId, required: true, index: true }, school: { type: ObjId, ref: "School" }, name: { type: String, required: true }, layout: { type: String, default: "standard" }, answerSpace: { type: Boolean, default: false }, instructions: [String], rows: [RowS],
  standard: String, subject: String, season: String, durationMin: Number, maxMarks: Number, passingMarks: Number, difficultyShares: { Easy: Number, Moderate: Number, Challenging: Number }, sampleKey: String, sampleUrl: String, sampleName: String }, T); return s; })());
/** Paper-generation requests per teacher per calendar day (IST); see lib/quota.ts. */
export const DailyUsage = M("DailyUsage", (() => { const s = S({ owner: { type: ObjId, required: true }, day: { type: String, required: true }, papers: { type: Number, default: 0 } }, T); s.index({ owner: 1, day: 1 }, { unique: true }); s.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 86400 }); return s; })());
export const AIUsageLog = M("AIUsageLog", S({ owner: ObjId, purpose: String, model: String, inputTokens: Number, outputTokens: Number, ms: Number, ok: Boolean, error: String }, T));
export { mongoose };
