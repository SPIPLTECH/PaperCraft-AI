# Requirements traceability – PaperCraft AI

Source: *PaperCraft_AI_Functional_Requirements_v1.docx* (18 sections) plus the Master Development Prompt.
Status: **Done** = implemented and exercised by tests or build · **Done (untested live)** = implemented but needs your MongoDB/Groq/Cloudinary credentials to verify · **Partial** / **Not built** = see notes.

| § | Requirement | Status | Where |
|---|---|---|---|
| 1 | Product vision (teacher decides, AI assists, system validates, teacher approves) | Done | Approval gates: source approval, per-question lock/edit, advisory-only validation, `finalize` |
| 2 | Three-panel workspace: setup / blueprint / live preview; step workflow on small screens | Done | `app/(app)/exams/[id]/page.tsx`, `components/exam/*` |
| 3 | School profiles (multiple per teacher; logo, address, board, medium, standard, subject, reusable paper format) | Done (untested live) | `app/(app)/schools`, `api/schools`, `School.paperFormat` |
| 3 | Sources: syllabus, textbook, chapter PDFs, scanned pages, notes, previous papers, question banks, manual topics/outcomes | Done (untested live) | `api/sources`, `services/document/*`; scanned PDFs via rasterize + OCR (rasterizer tested; OCR needs network for language data) |
| 3 | Extract chapters/topics/subtopics for teacher verification; retain approved material | Done (untested live) | `services/ai/syllabusService.ts`, `sources/[id]` review + Approve |
| 3 | Exam configuration (all parameters, sets A/B/C, passing marks not printed unless chosen) | Done | `SetupPanel`, `Examination` model, `printPassing` |
| 3 | Entire syllabus / selected chapters / selected topics; exclude untaught content | Done | scope selector; unselected chapters never reach generation or validation |
| 3 | Chapter weightage: automatic or exact; totals validated | Done | `lib/blueprint.ts`, tested |
| 4 | Blueprint with all 14 question types + custom, quantity, attempt, marks, difficulty, chapter allocation | Done | `BlueprintPanel`, `lib/constants.ts`, `lib/planner.ts` |
| 5 | Compulsory, any N of M, OR alternatives; offered vs attempted marks; choices must not undermine coverage | Done | `rowErrors`, `validate.ts` (CHOICE_EQUIVALENCE, CHOICE_COVERAGE, OR_CHAPTER) |
| 5 | Choices *within* an individual question (internal choice inside one question) | Partial | Supported via OR-pair rows and by editing question text; no dedicated sub-choice editor |
| 6 | Difficulty by marks (30/50/20 default, editable), deviation reporting | Done | `distributeMarks`, validation `DIFFICULTY`, tested |
| 6 | Bloom's Taxonomy, learning outcomes, competency-based, answering-time estimate with override and warning | Done | Advanced mode (`BlueprintPanel`, `planner` bloom slots, outcomes in prompts), `lib/timing.ts` |
| 7 | Generate from approved sources; edit / replace / regenerate / lock / remove / manual insert; alternatives; change marks/difficulty/wording; locked never overwritten silently | Done (untested live) | `QuestionsPanel`, `api/questions/*`, `generate` route (locked kept; 409 on overwrite) |
| 7 | Source reference when available (never invented) | Done | page only from retrieved passage the model cites (`questionService.normalize`) |
| 8 | Deterministic QA (marks, counts, numbering, coverage, weightage, difficulty, duplicates, choices, answers, MCQ, scheme sums, time) + AI-assisted QA (ambiguity, multiple correct, language, answer leakage) | Done | `lib/validate.ts` (tested), `paperQualityService.reviewQuestions`; never auto-modifies |
| 9 | Answer key and marking scheme (steps, alternatives, units); editable; AI-assisted | Done (untested live) | `Question.marking`, `api/questions/:id/answer`, export `doc=key|scheme` |
| 10 | Multiple sets: shuffle with per-set key | Done | `buildPaper`, tested |
| 10 | Equivalent sets / independent sets (marked Phase 2 in the spec) | Done (untested live) | `api/examinations/:id/generate-set`; sets share blueprint slots (same section, type, marks, chapter, difficulty); validated for equal marks and repeats (`validateAllSets`) |
| 11 | Standard layouts; upload school sample format | Done (untested live) | Standard/Compact + Templates page; sample upload is stored and AI suggests instructions and section structure (visual design is not copied) |
| 11 | Separate paper / key / scheme as print-ready A4 PDF and editable Word; header, logo, marks right, page numbers; Marathi, Hindi, English; scientific symbols | Done | `services/export/*`, `buildPaper`; PDF and DOCX generated and inspected |
| 11 | Tables, diagrams, chemical equations, equations | Partial | Match-the-following tables and Unicode equations/chemical formulas supported; diagrams are described in text (no image generation – Phase 2 "automatic diagram generation") |
| 12 | Private question bank; fields incl. usage history; search/filter/edit/delete/manual add; avoid previous 3 exams; 50% reuse | Done (untested live) | `question-bank`, `generate` route options |
| 13 | Quick / Custom (primary) / Advanced modes | Done | `BlueprintPanel`, `api/ai/blueprint` (with deterministic fallback) |
| 14 | Complete teacher journey, steps 1–9, saved to history | Done (untested live) | whole app; Examinations page = history |
| 15 | Phase 1 scope | Done | see above |
| 15 | Phase 2: school administration | Partial | Admin role (credentials from `.env`) sees all teachers' AI usage; no school-level user management |
| 15 | Phase 2: shared departmental bank; student performance analysis; online exam integration; automatic diagram generation | Not built | Deliberately out of scope; question bank is private by design (spec §12) |
| 16 | Relationship with Orange Tree LMS / provision for future integration | Provision only | Clean REST API and owner-scoped models; no integration built |
| 17 | Pending decisions | See `docs/PENDING_DECISIONS.md` | Kept configurable, not hard-coded |
| 18 | Product philosophy | Done | see §1 |

## From the Master Development Prompt (beyond the spec)
| Item | Status |
|---|---|
| Register, login, logout, forgot/reset password, change password, profile | Done (reset emails need SMTP; in development the link is shown on screen) |
| Roles Teacher / Admin | Done (admin only adds the all-teacher AI usage view) |
| Notifications (generation, extraction, finalize events) | Done |
| Templates and Settings pages | Done |
| AIUsageLog with token logging | Done, visible under Settings |
| Rate limiting, upload validation (size, MIME, real file signature), owner-scoped access, hashed passwords, httpOnly cookie | Done (rate limiter is per-instance memory) |
| Responsive, accessible UI; Lucide icons only; no emojis | Done |
| Live end-to-end test with real MongoDB/Groq | **Not performed** – services unreachable in the build environment |
