# CoursePilot

Upload your syllabus. Get your deadlines.

A minimal MVP: paste syllabus text (or pick a PDF), click **Extract Deadlines**, and
see assignments, exams, quizzes, and due dates in a clean table.

Built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**.

## How it works

- The home page (`app/page.tsx`) posts the syllabus text to **`/api/extract`**.
- The API route (`app/api/extract/route.ts`):
  - If `OPENAI_API_KEY` is set, it asks OpenAI to extract deadlines as structured JSON.
  - If the key is missing (or the call fails, or no text was provided), it returns
    **sample deadlines** so the UI still works end-to-end.
- Results render in a table: **Course · Title · Type · Due Date · Notes**.

### API response shape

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

(The route also adds a `source` field — `"openai"` or `"sample (…)"` — so the UI can
show where the data came from. It's additive and safe to ignore.)

## Getting started

```bash
cd coursepilot
npm install

# optional — enable real extraction:
cp .env.example .env.local
# then put your key in .env.local:  OPENAI_API_KEY=sk-...

npm run dev
# open http://localhost:3000
```

Without an API key it runs fine and returns sample data.

## Not included (yet)

- **PDF parsing** — the file input is a placeholder; extraction uses pasted text.
- **Google Calendar sync** and a **database** — intentionally out of scope for this MVP.
