# CalmWords

Private, asynchronous text counseling for adults (18+) in the United States and United Kingdom.
"A quiet room, in writing": write any time, receive thoughtful replies in your counselor's published
working hours. Not an emergency service; messages are not continuously monitored.

Original brand, design and copy. A public reference site was used only to understand the business
model — no branding, text, images or code were copied.

## Stack
Next.js (App Router) · TypeScript strict · React · Tailwind CSS · lucide-react · Zod ·
React Hook Form · Supabase (auth/realtime/private storage) · Stripe Checkout/Billing ·
Resend · Vitest.

## Run locally (demo mode, no credentials needed)
```bash
npm install
npm run dev        # http://localhost:3000
npm test           # Vitest unit tests
npm run typecheck
npm run build
npm start          # production server
```
With no environment variables the app runs on clearly labelled demo adapters: demo counselors,
demo checkout (no payment), demo messaging replies, local demo sign-in (choose customer /
counselor / admin on the login page).

## Configure real integrations
Copy `.env.example` to `.env.local` and fill in:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
  (server-only). Apply `supabase/migrations/0001_init.sql`, then `supabase/seed.sql`.
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
  (test mode first). Point a Stripe webhook at `/api/webhooks/stripe`.
- `RESEND_API_KEY`, `EMAIL_FROM` for generic transactional email (never clinical content).
- `NEXT_PUBLIC_SITE_URL` for canonical/hreflang/sitemap URLs.

## Deploy
This is a Node.js app (not static hosting):
- **Hostinger:** use a plan with Node.js support (hPanel → Websites → Node.js), connect the
  GitHub repo `sacqa/calmwords`, build command `npm run build`, start command `npm start`,
  set the environment variables above, and point the domain at the app. Shared plans without
  Node.js can only serve the earlier single-file preview, not this codebase.
- **Any Node host / VPS:** `npm ci && npm run build && npm start` behind HTTPS.

## What is real vs demo vs gated
See `docs/production-readiness.md`. In short: full UI/routes/matching/API code is here;
payments, auth, database and email activate with credentials; clinical service must stay
disabled until credential verification, legal/clinical review, vendor agreements and safety
procedures are approved. No testimonials, ratings or compliance claims are made anywhere.

## Docs
- `docs/api.md` — API routes
- `docs/database.md` — schema diagram (Mermaid)
- `docs/keyword-mapping.md` — keyword-to-page mapping (hypotheses, no invented volumes)
- `docs/seo-calendar-90-days.md` — 90-day content calendar
- `docs/security-launch-checklist.md` — security/privacy/clinical launch checklist
- `docs/production-readiness.md` — honest status report
