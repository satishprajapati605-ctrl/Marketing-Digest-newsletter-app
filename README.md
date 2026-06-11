# 📈 Marketing Digest

A daily email digest of the latest PPC & SEO articles from your chosen sources.
Every morning at **10:00 AM IST** it pulls all the RSS feeds, emails you the new
articles grouped by category, and each headline links to an **AI-generated
summary** (TL;DR, key points, marketer takeaways).

## Stack

- **Next.js 16** (App Router) + TypeScript + Tailwind
- **Neon Postgres** — stores articles + cached summaries
- **OpenAI** (`gpt-4o-mini`) — on-click article summaries
- **Resend** — email delivery
- **Vercel Cron** — the 10 AM IST schedule

## How it works

```
10 AM IST (Vercel Cron) → /api/cron/digest
   → fetch all RSS feeds → store new articles in Neon
   → pick newest un-emailed (last 24h, Mon 72h; 5/source, 30 max)
   → email digest via Resend
You click a headline → /article/[id]
   → first time: fetch article → OpenAI summary → cache in Neon
   → after that: instant from cache
```

## Local development

1. Copy `.env.example` to `.env.local` and fill in your keys.
2. Install + run:
   ```bash
   npm install
   npm run dev
   ```
3. Open http://localhost:3000 and click **“Run digest now”** to fetch feeds and
   send a test email immediately. Click any article to see its AI summary.

## Configuration

- **Sources:** edit [`lib/sources.ts`](lib/sources.ts) — add/remove feeds, set category.
- **Time window / caps:** [`lib/digest.ts`](lib/digest.ts) (`PER_SOURCE_CAP`, `TOTAL_CAP`, window hours).
- **Summary style:** the prompt in [`lib/summarize.ts`](lib/summarize.ts).
- **Email design:** [`lib/email.ts`](lib/email.ts).

## Environment variables

| Var | Purpose |
|-----|---------|
| `DATABASE_URL` | Neon Postgres connection string |
| `OPENAI_API_KEY` | OpenAI key for summaries |
| `RESEND_API_KEY` | Resend key for sending email |
| `DIGEST_FROM_EMAIL` | Sender (use `onboarding@resend.dev` until you verify a domain) |
| `DIGEST_TO_EMAIL` | Your inbox |
| `APP_URL` | Base URL for links in the email (`http://localhost:3000` locally, your Vercel URL in prod) |
| `CRON_SECRET` | Protects `/api/cron/digest` so only Vercel can trigger it |

## Deploy to Vercel

1. Push this repo to GitHub and import it in Vercel.
2. Add all env vars above in **Project → Settings → Environment Variables**
   (set `APP_URL` to your production URL).
3. Deploy. The schedule in [`vercel.json`](vercel.json) (`30 4 * * *` UTC =
   10:00 AM IST) runs `/api/cron/digest` automatically. Vercel sends the
   `CRON_SECRET` as a Bearer token.

## Notes

- **White Shark Media** blocks automated feed requests (HTTP 403). The run skips
  it gracefully and reports it under `errors`. To include it, a headless-browser
  fetch or their newsletter would be needed.
- To verify a sending domain (better deliverability, custom from-address), add it
  in the Resend dashboard and update `DIGEST_FROM_EMAIL`.
