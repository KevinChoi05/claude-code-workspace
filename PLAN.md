# SyllaSync — Syllabus → Google Calendar Assistant

Drop a syllabus PDF → AI reads out every quiz / homework / exam / project due date
→ review & edit → one click sends them to your Google Calendar, color-coded so you
always know what's due.

> **Status:** clickable HTML5 prototype in [`prototype/index.html`](prototype/index.html)
> (open it in a browser). Data is simulated — the plan below is how we make it real.

---

## The flow (what the user does)

1. **Upload** a syllabus (PDF / DOCX / pasted text).
2. **AI reads it** — extracts text, finds dates, classifies each item, resolves
   relative dates like "Week 3" / "end of midterms".
3. **Review** — a clean list of detected events with type, date, time, a source
   snippet, and an AI-confidence score. User edits/unchecks anything wrong.
4. **Sync** — events are written to Google Calendar (into a dedicated per-course
   calendar so the whole course can be toggled on/off), with reminders.

---

## Architecture

```
 ┌──────────┐   PDF/text    ┌──────────────┐   text    ┌─────────────────┐
 │ Frontend │ ────────────► │   Backend    │ ────────► │  Claude (LLM)   │
 │ (web app)│ ◄──────────── │  API server  │ ◄──────── │  date extractor │
 └────┬─────┘   event list  └──────┬───────┘  JSON      └─────────────────┘
      │                            │
      │  "Sync" / edits            │  OAuth tokens, event-ID mapping (DB)
      ▼                            ▼
 ┌──────────────────────────────────────────┐
 │        Google Calendar API                │  ← create / update / delete events
 └──────────────────────────────────────────┘
```

### 1. Frontend
- Web app (React/Vite, or keep it static for the MVP). Mobile-friendly.
- Drag-drop upload, processing animation, editable review table, calendar preview,
  Google sign-in button.

### 2. PDF / document parsing
- **Text PDFs:** `pdf.js` (in-browser) or `pdfplumber` / `PyPDF` (server).
- **Scanned PDFs / images:** OCR fallback (Tesseract or a cloud OCR API).
- Keep page numbers + surrounding text so we can show "where we found this".

### 3. The extraction brain (the actual AI)
- Send the syllabus text to **Claude via the Anthropic API** with a structured-output
  prompt. Ask for strict JSON, one object per deadline:
  ```json
  {
    "title": "Midterm Exam",
    "type": "exam",          // quiz | homework | exam | project | reading | lecture
    "date": "2026-10-15",
    "time": "18:00",          // or null / "all-day"
    "confidence": 0.98,
    "source_text": "MIDTERM: Thu Oct 15, 6pm, Room 1100"
  }
  ```
- **Relative-date resolution:** ask the user for the term start date + meeting days,
  then resolve "Week 3 / Tuesday" → a real date. Flag low-confidence guesses for review.
- **Timezone** comes from the user's Google Calendar settings.

### 4. Google Calendar integration
- **OAuth 2.0** Google sign-in (`calendar.events` scope).
- Create a **dedicated calendar per course** ("CS 201") so a student can show/hide a
  whole class at once and color it distinctly.
- Map each extracted item → a Calendar event; **store the event IDs** in our DB so a
  re-upload can *update* instead of duplicating, and "undo" can delete cleanly.
- Reminders: default 1 day before; extra 1 hour before exams.
- Color by type (quiz/homework/exam/project) using Calendar `colorId`.

### 5. Backend & storage
- Node/Express or Python/FastAPI.
- DB (Postgres or SQLite to start): users, OAuth tokens (encrypted), courses,
  events + their Google event IDs.

---

## Build roadmap

| Phase | Goal | Deliverable |
|------|------|-------------|
| 0 | **Prototype** (done) | Clickable HTML5 mockup of the full flow |
| 1 | **Extraction MVP** | Paste/upload text → Claude returns JSON deadlines → show review table |
| 2 | **Real PDF parsing** | `pdf.js`/`pdfplumber` + OCR fallback wired in |
| 3 | **Google Calendar write** | OAuth, create dedicated calendar, push events with reminders |
| 4 | **Edit / re-sync / undo** | Event-ID mapping, update on re-upload, one-click remove |
| 5 | **Polish** | Multi-course dashboard, recurring lectures, conflict detection, mobile |

---

## Open questions (for you)
- **Where should it run?** Web app, or a personal script just for you?
- **One course at a time, or a whole-semester dashboard** with several syllabi?
- **Privacy:** syllabi stay only in your account — confirm that's the bar.

## Note on this environment
This Claude Code session already has **live Google Calendar tools connected**, so we can
test the real "create events" step on an actual calendar before building the full app —
a fast way to prove Phase 3 works.
