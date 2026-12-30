# CalmWords

Private, asynchronous text counseling for adults (18+) in the United States and United Kingdom.
"A quiet room, in writing": write any time, receive thoughtful replies in your counselor's published
working hours. Not an emergency service; messages are not continuously monitored.

Original brand, design and copy. A public reference site was used only to understand the business
model — no branding, text, images or code were copied.

## Stack
Next.js (App Router) · TypeScript strict · React · Tailwind CSS · lucide-react · Zod ·
React Hook Form · Supabase (auth/realtime/private storage) · Stripe Checkout/Billing ·
Resend · PayPal Orders API (primary merchant; Stripe optional) · Vitest.

## Run locally
```bash
npm install
npm run dev        # http://localhost:3000
npm test           # Vitest unit tests
npm run typecheck
npm run build
npm start          # production server
```
The demo system is **off by default**. Without credentials the site is honest about it:
PayPal checkout returns "PayPal is not configured yet" (no fake payment), accounts show
"Accounts are not open yet", and messaging is closed rather than auto-replying.
For a local preview with labelled demo data only, set `NEXT_PUBLIC_DEMO_MODE=true`.

## PayPal setup (primary payment merchant)
1. Go to **developer.paypal.com** → Apps & Credentials. Create an app under **Sandbox**
   first. Copy its **Client ID** and **Secret**.
2. Set env vars (locally in `.env.local`, on Hostinger in the Node.js app's
   Environment variables, then redeploy):
   - `PAYPAL_CLIENT_ID` = sandbox (later live) client id
   - `PAYPAL_CLIENT_SECRET` = sandbox (later live) secret — server-only, never commit it
   - `NEXT_PUBLIC_PAYPAL_CLIENT_ID` = same client id
   - `PAYPAL_ENV=sandbox` for testing, `PAYPAL_ENV=live` only with live credentials
   - `NEXT_PUBLIC_SITE_URL=https://proven-linen-wren-53.hostingersite.com`
   - `NEXT_PUBLIC_DEMO_MODE=false`
3. Test: open `/us/get-started`, complete matching, choose a counselor + plan,
   **Pay with PayPal**, approve with a PayPal sandbox buyer account, and confirm you
   land on `/checkout/success` with "Payment confirmed". Amounts are computed
   server-side (US $39/$129/$199, UK £29/£99/£159); only plan + region are sent to PayPal.
4. Webhook: in the same PayPal app, add a webhook for event
   `PAYMENT.CAPTURE.COMPLETED` pointing to
   `https://proven-linen-wren-53.hostingersite.com/api/webhooks/paypal`,
   then set `PAYPAL_WEBHOOK_ID` to the webhook id PayPal shows and redeploy.
5. Go live: create/switch to a **Live** app in PayPal, replace the three PayPal
   credential values with the live ones, set `PAYPAL_ENV=live`, add the live webhook
   (same URL) and its id, redeploy, and make one small real purchase to verify.

## Configure other integrations
Copy `.env.example` to `.env.local` and fill in:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
  (server-only). Apply `supabase/migrations/0001_init.sql`, then
  `supabase/migrations/0002_paypal.sql`, then `supabase/seed.sql`.
  Until Supabase is configured, accounts honestly show "not open yet".
- `RESEND_API_KEY`, `EMAIL_FROM` for generic transactional email (never clinical content).
- Stripe keys are optional (alternative merchant); PayPal is primary.
- `NEXT_PUBLIC_SITE_URL` for canonical/hreflang/sitemap URLs and PayPal return URLs.

## Deploy
This is a Node.js app (not static hosting):
- **Hostinger:** use a plan with Node.js support (hPanel → Websites → Node.js), connect the
  GitHub repo `sacqa/calmwords`, build command `npm run build`, start command `npm start`,
  set the environment variables above, and point the domain at the app. Shared plans without
  Node.js can only serve the earlier single-file preview, not this codebase.
- **Any Node host / VPS:** `npm ci && npm run build && npm start` behind HTTPS.

## Go-live checklist (read before taking real payments)
See `docs/production-readiness.md` and `docs/security-launch-checklist.md`. In short:
- [ ] PayPal sandbox purchase verified end to end, then live credentials + webhook set
- [ ] Real, credential-verified counselors onboarded — the profiles in `lib/data.ts`
      are labelled demo profiles and must be replaced, never presented as real clinicians
- [ ] Supabase project live (migrations applied, RLS checked) so accounts, messaging
      and payment records persist; until then messaging/accounts stay closed
- [ ] Legal/clinical review of privacy, terms, confidentiality limits, crisis and
      refund copy (currently draft-labelled), plus safeguarding/escalation procedures
- [ ] Resend domain verified for transactional email
- [ ] Custom domain + HTTPS, `NEXT_PUBLIC_SITE_URL` updated, PayPal return/webhook
      URLs updated to match
No testimonials, ratings or compliance claims are made anywhere.

## Docs
- `docs/api.md` — API routes
- `docs/database.md` — schema diagram (Mermaid)
- `docs/keyword-mapping.md` — keyword-to-page mapping (hypotheses, no invented volumes)
- `docs/seo-calendar-90-days.md` — 90-day content calendar
- `docs/security-launch-checklist.md` — security/privacy/clinical launch checklist
- `docs/production-readiness.md` — honest status report
