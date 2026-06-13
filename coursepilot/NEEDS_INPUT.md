# NEEDS_INPUT.md — Blocked on Human Decisions

## 🔴 Google Calendar Sync (M5)

**Status:** Code is fully implemented and builds clean. Blocked on credentials.

**What's needed:**
1. **Google OAuth 2.0 Client ID and Secret** — Create at https://console.cloud.google.com/apis/credentials
   - Create a new OAuth 2.0 Client ID
   - Type: Web application
   - Authorized redirect URIs: `https://your-deployed-url/api/auth/callback/google`
   - For local dev: `http://localhost:3000/api/auth/callback/google`
2. **Enable Google Calendar API** — At https://console.cloud.google.com/apis/library/calendar-json.googleapis.com
3. **Set environment variables:**
   ```
   GOOGLE_CLIENT_ID=*** GOOGLE_CLIENT_SECRET=*** AUTH_SECRET=*** (generate with: openssl rand -base64 32)
   ```

---

## 🟡 Database (M6)

**Status:** Needs hosting decision.

**Options:**
1. **Neon Postgres** (free tier) — https://neon.tech
2. **Supabase Postgres** (free tier) — https://supabase.com
3. **Vercel Postgres** (paid) — Integrated with Vercel
4. **Local SQLite** — Simplest, no setup

**What's needed:**
- A `DATABASE_URL` connection string
- Choose a hosting provider

---

## 🟢 Deployment (M1)

**Status:** Ready to deploy.

**What's needed:**
- Vercel account (recommended — supports Next.js natively)
- Or any Node.js hosting (Railway, Fly.io, Render)

**To deploy on Vercel:**
```bash
npm i -g vercel
cd coursepilot
vercel
# Follow prompts, set env vars in Vercel dashboard
```
