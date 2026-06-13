# CoursePilot — Project Goal & Autonomous-Agent Brief

## North-star goal

CoursePilot is a **deployed, public web app that turns any course syllabus into a
calendar.** A student pastes syllabus text or uploads a PDF; AI extracts every
deadline (assignments, exams, quizzes, projects, readings) into a clean, **editable**
table; then the student syncs those deadlines straight to their **Google Calendar** —
color-coded by type, with reminders. Accounts keep their courses saved, and it's
hardened enough that anyone on the internet can use it without running up the owner's
API bill.

### Definition of Done (all must be true)

1. Live at a public URL anyone can open; production build is clean.
2. Accepts pasted text **and** real text-based PDFs; scanned/unreadable PDFs fail with a clear message.
3. `/api/extract` keeps the JSON contract below and validates/normalizes output so a bad AI response never breaks the UI.
4. Works **with** an API key (real extraction) **and without** one (sample fallback).
5. Public-use guardrails: per-visitor rate limiting, max input size, input validation.
6. Extracted rows are editable and deletable before syncing.
7. Signed-in users can sync selected deadlines to Google Calendar: dedicated per-course calendar, color-coded, reminders; re-sync updates instead of duplicating (tracks event IDs).
8. User accounts + a database so courses persist; a dashboard lists them.
9. Mobile-responsive, accessible UI with loading / empty / error states everywhere.
10. Automated tests pass in CI; README covers setup + deploy.

### API contract (must not break)

```json
{
  "course": "string",
  "items": [
    {
      "title": "string",
      "type": "assignment | exam | quiz | project | reading | other",
      "dueDate": "YYYY-MM-DD or unknown",
      "notes": "string"
    }
  ]
}
```

---

## Prompt for an autonomous agent (e.g. Hermes)

Paste everything in the block below as the agent's task.

```text
You are an autonomous software engineer. Take the CoursePilot project from its
current MVP to a finished, publicly usable product. Work in iterations and KEEP
GOING until every item in "Definition of Done" passes — do not stop after one change.

PRODUCT
CoursePilot turns a course syllabus into a calendar. A student pastes syllabus text
or uploads a PDF; the app uses AI to extract every deadline (assignments, exams,
quizzes, projects, readings) into a clean, editable table; the student then syncs
those deadlines to their Google Calendar, color-coded by type and with reminders.
It must be deployed at a public URL that anyone can use.

REPOSITORY
- Repo: github.com/KevinChoi05/claude-code-workspace
- The app is in the coursepilot/ subdirectory: Next.js (App Router) + TypeScript + Tailwind.
- Current state: home page (paste text + placeholder PDF input + "Extract Deadlines");
  POST /api/extract calls OpenAI when OPENAI_API_KEY is set, otherwise returns sample
  data; results render in a table (Course / Title / Type / Due Date / Notes).
  No real PDF parsing, no Google Calendar, no database yet.

DEFINITION OF DONE (all must be true)
1. Deployed and publicly reachable; production build is clean.
2. Accepts pasted text AND real text-based PDFs; scanned/unreadable PDFs fail gracefully.
3. /api/extract keeps this contract and validates/normalizes output so bad AI responses
   never break the UI:
   { "course": string,
     "items": [ { "title": string,
                  "type": "assignment|exam|quiz|project|reading|other",
                  "dueDate": "YYYY-MM-DD" | "unknown",
                  "notes": string } ] }
4. Works WITH an API key (real extraction) and WITHOUT one (sample fallback).
5. Public-use guardrails: per-IP rate limiting, max input size, request validation.
6. Extracted rows are editable and deletable before syncing.
7. Signed-in users can sync selected deadlines to Google Calendar: a dedicated
   per-course calendar, color-coded by type, with reminders; re-syncing updates
   existing events instead of duplicating (track Google event IDs).
8. User accounts + a database (e.g. Postgres) so courses persist; a dashboard lists them.
9. Mobile-responsive, accessible UI with loading / empty / error states everywhere.
10. Automated tests (extraction normalization + API route + one e2e happy path) run
    in CI and pass; README documents setup and deployment.

INVARIANTS (never violate)
- The app must ALWAYS build (npm run build) and run both with and without OPENAI_API_KEY
  — keep the sample-data fallback working at every step.
- Never commit secrets. All keys come from environment variables only.
- Keep the stack: Next.js App Router + TypeScript + Tailwind. Keep the extraction
  provider behind a single swappable module (currently OpenAI).
- Never break the /api/extract JSON contract above.

MILESTONES (do in order; each must pass its check before moving on)
M1 Deployable public app — clean production build; deploy config + docs; live URL works.
M2 Real PDF parsing — upload a text PDF -> extracted text -> deadlines; bad PDFs handled.
M3 Public guardrails — rate limiting (429 on abuse), max input size (rejected cleanly).
M4 Editable review + UX polish — edit/delete rows; responsive; loading/empty/error states.
M5 Google Calendar sync — OAuth sign-in; per-course calendar; color + reminders; re-sync
   updates not duplicates.
M6 Accounts + persistence — auth + DB; courses persist; dashboard.
M7 Tests + reliability — unit + e2e tests in CI; monitoring; finalized README.

WORKING AGREEMENT
- Work on a feature branch. Make small, logical commits with clear messages; push often.
- After every change run `npm run build` and a quick smoke test; never leave it broken.
- Open a pull request per completed milestone, summarizing the change and how you verified it.
- Add/keep tests as you go (start with extraction normalization and the API route).

WHEN BLOCKED
- If you need a human decision or a credential you don't have (Google OAuth client,
  a hosting login, a paid API key), DON'T spin: write exactly what you need into
  coursepilot/NEEDS_INPUT.md, commit it, and continue with any milestone that isn't
  blocked. Never repeat the same failing action more than ~3 times — re-diagnose or move on.

STOP CONDITION
Stop when every Definition of Done item is satisfied and the milestone PRs are merged
(or ready to merge). Then summarize what shipped and anything still blocked on human input.
```
