# PaperCraft AI – Teacher's Assessment Studio
SPIPL SI Tech · Next.js 14 (App Router) · TypeScript · MongoDB Atlas (Mongoose) · Groq `openai/gpt-oss-120b` (Responses API)

Teacher decides. AI assists. System validates. Teacher approves.

## 1. Quick start
```bash
npm install
cp .env.example .env.local      # fill in values (section 2)
npm run dev                     # http://localhost:3000
npm test                        # core logic tests (marks engine, planner, validation, paper sets)
npm run typecheck
```
Production: `npm run build && npm start` (Node 18.18+). On Vercel set the same env vars; note Vercel's 4.5 MB request-body limit for uploads, so large textbooks need a Node host or direct-to-Cloudinary uploads. Generation routes use `maxDuration = 300`.

## 2. Environment variables
| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB Atlas connection string (allow your server IP in Atlas Network Access) |
| `AUTH_SECRET` | yes | Signs the httpOnly session cookie (16+ chars; `openssl rand -base64 32`) |
| `GEMINI_API_KEY` | yes for AI | Server-side only, never sent to the browser. Gemini Interactions API |
| `GEMINI_MODEL` | no | Default `gemini-4-hydrogen` |
| `GEMINI_FALLBACK_MODEL` | no | Used while the main model is overloaded. Default `gemini-3-flash-preview` |
| `AI_PROVIDER` | no | Which provider is tried first: `gemini` (default) or `groq`. If it fails, the other one is used automatically |
| `GROQ_API_KEY` | recommended | Server-side only. Backup provider when Gemini fails |
| `GROQ_MODEL` | no | Default `openai/gpt-oss-120b` |
| `GROQ_BASE_URL` | no | Default `https://api.groq.com/openai/v1` (calls `/responses`) |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | no | If empty, files go to `./uploads` and are served through an authenticated route |
| `MAX_UPLOAD_MB` | no | Default 15. Applies only to the server-side upload path (Retry, template samples); Academic Sources are read in the browser with no size limit |
| `CLOUDINARY_MAX_MB` | no | Largest original file kept in Cloudinary (default 10, the free-plan limit). Bigger books are still read in full; only their text is stored |
| `email_sender` `email_password` | yes for password reset | Gmail address and its Google App Password. Used to email the 6-digit reset code (OTP) |
| `SMTP_HOST` `SMTP_PORT` `SMTP_SECURE` `SMTP_USER` `SMTP_PASS` `SMTP_FROM` | no | Use another mail server instead of Gmail. Without any email setting the code is shown on screen in development only |
| `ADMIN_EMAIL` `ADMIN_PASSWORD` | no | Admin login credentials, read only from `.env`. Log in at `/login`; the admin account is created automatically. Admin sees all teachers' AI usage under Settings. That email cannot be registered as a teacher |
| `DAILY_PAPER_LIMIT` | no | Paper-generation requests per teacher per day (default `5`). Each Generate / Regenerate / Generate-set click counts once; nothing is counted if no question was produced. Resets at midnight India time. Admin is not limited |
| `NEXT_PUBLIC_APP_URL` | no | Public URL |

## 3. Teacher workflow
Register/login → school profile → upload source (PDF/DOCX/TXT/PNG/JPG) → AI chapter extraction → edit and **approve** chapters → create paper → scope (entire syllabus / chapters / topics) and chapter weightage → blueprint (Quick or Custom) → generate → per-question Edit / Alternatives / Regenerate / Lock / Remove / Insert / View answer → live checks (+ optional AI review) → live A4 preview → approve and finalize (saves to private question bank) → download PDF/Word for paper, answer key and marking scheme per set → history (open, duplicate, archive, delete).

## 4. Architecture
```
app/(auth) (app) api/   pages + REST route handlers
components/             UI primitives, shell, exam workspace panels
lib/                    blueprint.ts (marks engine), planner.ts, validate.ts, paper.ts, timing.ts  (pure; shared by client and server)
models/index.ts         Mongoose models
services/ai             gemini.ts (Interactions API client), groq.ts (optional), prompts.ts, question/syllabus/quality services
services/document       extraction (pdf/docx/txt/OCR), chunking, retrieval, storage
services/export         pdf.ts (pdfkit; Devanagari + scientific-symbol fonts), docx.ts
services/question       generation context and bank helpers
tests/                  core.test.ts, export.test.ts
```
`lib/paper.ts#buildPaper` produces one structure used by the live preview, PDF and DOCX, so exports match the preview.

Marks engine: "offered" and "to attempt" marks are separate; a blueprint is invalid unless attempt-marks equal maximum marks. Difficulty is allocated by marks (largest remainder). The planner assigns each question a chapter and difficulty to meet chapter weightage. Validation is deterministic (totals, counts, numbering, coverage, weightage, difficulty, duplicates, choice equivalence, answer completeness, MCQ sanity, marking sums, time). AI review is advisory only and nothing is silently modified.

## 5. Data models
`User`, `School` (+paperFormat), `AcademicSource` (chapters/topics/outcomes embedded, `approved`), `SourceChunk` (text-indexed passages with page numbers), `Examination` (config, weightage, blueprint rows; also the examination history), `Question` (locked/edited flags, marking steps, sourceRef), `QuestionBank` (private, deduplicated, usage history), `PaperTemplate`, `PasswordReset` (hashed, expiring tokens), `Notification`, `AIUsageLog`. Every document has an `owner` and every query is owner-scoped.

## 6. API (JSON; session cookie required except auth)
| Endpoint | Purpose |
|---|---|
| POST `/api/auth/register` `login` `logout`; GET `/api/auth/me` | Auth (bcrypt, JWT cookie, rate-limited) |
| GET/POST `/api/schools`; GET/PATCH/DELETE `/api/schools/:id`; POST `/api/schools/:id/logo` | School profiles |
| GET/POST `/api/sources` (multipart or JSON manual); GET/PATCH/DELETE `/api/sources/:id`; POST `/api/sources/:id/extract` | Sources, AI chapter extraction, approval |
| GET/POST `/api/examinations`; GET/PATCH/DELETE `/api/examinations/:id`; POST `…/duplicate` | Examinations and history |
| POST `/api/ai/blueprint` | Quick-mode blueprint (validated; deterministic fallback) |
| POST `/api/examinations/:id/generate` | `rowIds`, `regenerate`, `bankPercent`, `avoidRecent` |
| POST `/api/examinations/:id/questions` | Insert manual question |
| PATCH/DELETE `/api/questions/:id`; POST `…/regenerate` `…/alternatives` `…/answer` | Per-question controls (locked gives 409 unless confirmed) |
| POST `/api/examinations/:id/validate` | AI academic review (advisory) |
| POST `/api/examinations/:id/finalize` | Errors give 422, warnings give 409 unless accepted; saves to bank |
| GET `/api/exports/:id?doc=paper\|key\|scheme&format=pdf\|docx&set=A` | Downloads |
| POST `/api/examinations/:id/generate-set` | Equivalent paper set from Set A |
| POST `/api/auth/forgot` `reset` `password`; PATCH `/api/auth/me` | Password reset, change password, profile |
| GET/POST/DELETE `/api/notifications` | List, mark read, clear |
| GET/POST `/api/templates`; PATCH/DELETE `/api/templates/:id`; POST `…/sample` | Paper templates; sample-paper upload with AI structure suggestion |
| GET `/api/usage` | AI usage (own; all teachers for admins) |
| GET/POST `/api/question-bank`; PATCH/DELETE `/api/question-bank/:id` | Private question bank |

## 7. Specification coverage
See `docs/REQUIREMENTS_TRACEABILITY.md` (section-by-section status) and `docs/PENDING_DECISIONS.md` (spec §17).

Beyond Phase 1 this build also includes Advanced mode (Bloom's distribution, learning outcomes, competency framing), equivalent paper sets, Templates (with AI-read sample papers), Settings (profile, password, AI usage), notifications, forgot/reset password, an Admin usage view, and OCR for scanned PDFs.

Not built: automatic diagram generation, shared departmental bank, student analysis, online-exam integration, preloaded Board content (all out of scope or pending approval).

## 8. Deployment notes
1. Create a MongoDB Atlas cluster, allow your server's IP, put the URI in `MONGODB_URI`.
2. Set `AUTH_SECRET`, `GEMINI_API_KEY`, and optionally Cloudinary, SMTP and `ADMIN_EMAIL`.
3. `npm ci && npm run build && npm start` behind HTTPS (cookies are `secure` in production). Use a Node host that allows long requests (generation uses up to 300 s) and persistent disk if Cloudinary is not configured.
4. Rate limiting is in-memory per instance; use a shared store (Redis) if you run several instances.
5. Admin: set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, restart, and log in at `/login`. To change the admin password, edit `.env` and restart.

## 9. Known limitations
- **Not exercised against live services in the build environment**: MongoDB Atlas, Groq, Cloudinary, SMTP and the Tesseract language-data download were unreachable there. Core logic, PDF/DOCX export (incl. Marathi and scientific symbols), PDF rasterization for OCR and the production build were tested. Your first run with real credentials is the integration test; report anything that fails.
- OCR processes the first 25 pages of a scanned PDF and needs internet on first use for language data.
- Page references come only from a retrieved passage the model cites; DOCX/TXT/manual sources have none. Equations are Unicode text, not LaTeX. Diagram questions ask students to draw; images are not generated.
- Retrieval uses MongoDB text search (keyword), not embeddings.
- Preview approximates export pagination. Password reset does not revoke existing sessions (7-day cookie).
- A full-paper generation can take 1-3 minutes.
