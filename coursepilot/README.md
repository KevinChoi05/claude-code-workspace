# CoursePilot

**Turn any course syllabus into a Google Calendar — in seconds.**

CoursePilot is a web app that extracts deadlines from course syllabi using AI and syncs them to Google Calendar. Students paste syllabus text (or upload a PDF), get a clean editable table of all deadlines, and push them to their calendar with one click.

## Features

- 📝 **Paste & Extract** — Paste syllabus text, AI extracts every deadline
- 📄 **PDF Upload** — Upload text-based PDFs for extraction
- ✏️ **Editable Review** — Edit or delete any extracted row before syncing
- 📅 **Google Calendar Sync** — Color-coded, with reminders; re-sync updates without duplicates
- 🔒 **Public Guardrails** — Rate limiting, input validation, size limits
- 🔑 **Works Without API Key** — Falls back to sample data for demo/testing

## Tech Stack

- **Next.js 16** (App Router) + **TypeScript** + **Tailwind CSS**
- **OpenAI API** (swappable extraction provider)
- **Google Calendar API** (OAuth2)
- **Vercel** deployment

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Setup

```bash
cd coursepilot
npm install

# Copy env template
cp .env.example .env.local

# (Optional) Add your OpenAI API key to .env.local
# OPENAI_API_KEY=sk-...

# Run dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

### Without an API Key

The app works without `OPENAI_API_KEY` — it returns sample data so you can test the full UI flow. Great for demos and development.

### Build for Production

```bash
npm run build
npm start
```

## Deployment

### Vercel (Recommended)

```bash
npm i -g vercel
vercel
```

Set environment variables in the Vercel dashboard:
- `OPENAI_API_KEY` (optional)
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (for Calendar sync)

### Other Platforms

The standalone build output is in `.next/standalone/` — deploy it with any Node.js hosting (Railway, Fly.io, Render, Docker).

## Project Structure

```
coursepilot/
├── src/
│   ├── app/              # Next.js App Router pages & API routes
│   │   ├── api/extract/  # POST /api/extract endpoint
│   │   ├── layout.tsx    # Root layout
│   │   ├── page.tsx      # Home page (main UI)
│   │   └── globals.css   # Tailwind + global styles
│   ├── components/       # Reusable React components
│   ├── lib/              # Business logic (extraction, PDF parsing)
│   │   ├── extract.ts    # AI extraction + normalization
│   │   └── sample-data.ts # Sample fallback data
│   └── types/            # TypeScript type definitions
├── .env.example          # Environment variable template
├── next.config.ts        # Next.js configuration
└── README.md             # This file
```

## API Contract

### POST /api/extract

**Request:**
```json
{ "text": "syllabus text here..." }
```

**Response:**
```json
{
  "course": "CS 101 - Introduction to Computer Science",
  "items": [
    {
      "title": "Assignment 1: Variables",
      "type": "assignment|exam|quiz|project|reading|other",
      "dueDate": "2026-09-15",
      "notes": "Submit via Gradescope"
    }
  ]
}
```

## Status & Roadmap

- [x] M1: Deployable public app
- [x] M2: Real PDF parsing
- [x] M3: Public guardrails (rate limiting, input validation)
- [x] M4: Editable review + UX polish
- [ ] M5: Google Calendar sync (needs OAuth credentials)
- [ ] M6: Accounts + persistence (needs database)
- [ ] M7: Tests + CI

## License

MIT
