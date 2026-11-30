# Decisions pending approval (spec §17) and how the code treats them

None of these is hard-coded as a permanent product decision; defaults are easy to change.

| Decision (spec recommendation) | Treatment in the application |
|---|---|
| Audience: schoolteachers | Teacher accounts; Admin role exists only for AI-usage oversight (`ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`) |
| Standards: all supported, pilot 8–10 | Standard is a free field; nothing is restricted. Time estimates scale by standard band |
| Board / subjects: Maharashtra State Board; Mathematics and Science | Board is a school-profile choice (State Board, CBSE, ICSE, Other); subject is free text. **No syllabus or textbook content is preloaded** |
| Languages: English, Marathi, Hindi | Paper and answer-key language selectable per examination; headings, instructions and labels exist in all three |
| Independent web application | Standalone Next.js app |
| Academic sources: teacher-uploaded or authorised content | Only teacher uploads (or manual entry) are used; the app never fetches outside content |
| Teacher control: complete editing and final approval | Every question and answer editable; finalize requires zero errors; warnings need explicit confirmation |
| Formats: standard and school-specific templates | Standard / Compact layouts, per-school default instructions, Templates page, sample-paper upload with AI-suggested structure |
| Commercial model: after pilot | No billing, plans or payment code |
| Orange Tree integration: provision for the future | Owner-scoped REST API and models; nothing integrated |
| Pilot: 15–20 teachers | Nothing pilot-specific; rate limits and usage log exist to support one |
| **Key decision: preload Maharashtra State Board material?** | **Not preloaded.** Needs content-rights, accuracy and curriculum-version confirmation first. When approved it can be added as read-only shared `AcademicSource` records. |
