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
There is no sample-data mode. Account creation works immediately with zero
setup via built-in email/password auth (scrypt-hashed passwords, signed
session cookie); Supabase Auth takes over automatically once configured.
Without other credentials the site is honest about it: checkout shows
"payments are not available yet" until the admin connects PayPal or bank
transfer in **Admin → Payments** (no fake payment), messaging is
closed rather than auto-replying, matching returns a waitlist, and
dashboards show real rows or honest empty states. Checkout also refuses
payment (409) while no verified counselor can be matched — nobody is
charged for a counselor who does not exist.

## Payments setup — connect merchants in the admin panel

Customers choose at checkout: **PayPal** or **Bank transfer** (only methods
you have enabled + configured are offered; if none, checkout honestly says
payments are not available yet). Nobody is charged until a verified +
active counselor exists.

### PayPal (connect in admin — recommended)
1. Go to **developer.paypal.com** → Apps & Credentials. Create an app under
   **Sandbox** first. Copy its **Client ID** and **Secret**. If a secret was
   ever shared anywhere (chat, email, screenshot), **regenerate it in PayPal
   first** and use only the new one.
2. Sign in as admin → **Payments** → paste Client ID + Secret, mode
   **Sandbox**, enable PayPal, **Save**, then **Test connection**.
   The secret is stored AES-256-GCM encrypted on the server, is write-only
   (never shown again), and is excluded from backups. Set `SESSION_SECRET`
   in Hostinger for the strongest encryption key.
3. Webhook: in the same PayPal app add a webhook for event
   `PAYMENT.CAPTURE.COMPLETED` pointing to
   `https://proven-linen-wren-53.hostingersite.com/api/webhooks/paypal`
   (the Payments page shows the exact URL), then paste the Webhook ID
   PayPal shows into Admin → Payments.
4. Test purchase (once a verified counselor is onboarded): `/us/get-started`
   → matching → choose counselor + plan → **PayPal** → approve with a
   sandbox buyer → "Payment confirmed". Amounts come server-side from
   Admin → Plans; only plan + region are sent to PayPal.
5. Go live: create a **Live** PayPal app, paste its Client ID/Secret in
   Admin → Payments, switch mode to **Live**, add the live webhook + ID,
   test connection, then make one small real purchase to verify.
6. **Disconnect** in Admin → Payments deletes the stored credentials.
   The old `PAYPAL_*` env vars still work as a fallback when nothing is
   connected in admin; an admin connection takes precedence, and disabling
   PayPal in admin turns it off even if env vars exist.

### Bank transfer
Admin → **Payments** → enter bank name, account title, IBAN (checksum
validated) and/or account number, SWIFT/BIC, routing/sort code, currency
note and instructions, set pending-order expiry days, enable, save.
Customers choosing bank transfer see these details with a unique reference
(`CW-XXXXXXXX`) and the exact amount; the order stays **pending payment**
in Admin → **Orders** and in the customer's billing dashboard (where they
can add their transfer receipt reference). **Mark paid** in Orders only
after the money has arrived — that activates their plan. Orders also
support cancel, mark refunded (record), refund via PayPal (real refund,
admin-confirmed), admin notes, method/status filters and delete.


## Accounts + admin dashboard access

**Built-in auth works right now, no setup:** open `/auth/register`, create
an account with **noonnashpati@gmail.com** and a password you choose
yourself (nobody else sets or sees it) — that email is the default admin
(`ADMIN_EMAILS` env overrides it), so you land on **`/dashboard/admin`**
immediately. Any other email registers as a customer and lands on
`/dashboard`. Sign in later at `/auth/login` with the same email/password.
Password-reset email is not available in built-in mode yet.

Persistence caveat, plainly: built-in accounts are stored in
`data/users.json` on the server (or `AUTH_DATA_DIR` if set). On Hostinger
the app folder may reset on redeploy depending on plan, which would
delete built-in accounts — set `AUTH_DATA_DIR` to a persistent path if
your plan provides one, set `SESSION_SECRET` to a long random string you
generate, and move to Supabase (below) for production. `/api/health`
reports `auth.mode` and `auth.persistent` honestly.

**Supabase (recommended for production)** — required for messaging,
counselor data and payment records; once configured it becomes the auth
provider automatically:
1. Create a project at **supabase.com**. In the SQL editor run, in order:
   `supabase/migrations/0001_init.sql`, `supabase/migrations/0002_paypal.sql`,
   then `supabase/seed.sql` (roles, plans, prices — no people are seeded).
2. In Hostinger environment variables (then redeploy) set:
   - `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     (Supabase → Project Settings → API)
   - `SUPABASE_SERVICE_ROLE_KEY` (same page; server-only, never commit it)
   - `ADMIN_EMAILS=noonnashpati@gmail.com` (exact value; comma-separate to add more admins)
   - `SESSION_SECRET` = any long random string you generate yourself
     (optional if `SUPABASE_SERVICE_ROLE_KEY` is set — it is used as fallback)
3. Register/sign in with **noonnashpati@gmail.com** and your own password
   (or create that user in Supabase Authentication → Users). You land on
   `/dashboard/admin` automatically. Counselors (database role
   `counselor`) land on `/dashboard/counselor`; everyone else on
   `/dashboard`. Alternative to the allowlist: insert a `user_roles` row
   granting your profile the `super_admin` or `operations_admin` role.

## Admin panel — manage the whole website

Sign in as admin (register **noonnashpati@gmail.com** with your own password)
and open **`/dashboard/admin`**. The panel controls the entire website —
every change goes live immediately, no redeploy, and is recorded in the
audit log:

- **Overview** — real counts (users, counselors, plans, posts, waitlist,
  tickets, orders) + system/integration status (no secret values shown).
- **Settings** — site name, tagline, contact email, announcement banner
  on/off + text, homepage hero heading/subheading, footer text, and
  **maintenance mode** (public pages show a maintenance page; login and
  the admin panel always stay open, and a signed-in admin can browse
  normally).
- **Plans** — add/edit/delete pricing plans per region (price, currency,
  period, features, active, featured, sort). Public pricing and checkout
  amounts use these; inactive plans cannot be bought.
- **Counselors** — add/edit/delete counselors (credentials, license,
  jurisdictions, languages, specialties, capacity, photo URL). Only
  counselors marked **verified + active** appear publicly, in matching,
  and at checkout — until then matching waitlists and checkout refuses
  payment. Add real, credential-checked people only.
- **Blog** — add/edit/delete posts (slug, excerpt, body, region, SEO
  fields). Drafts are hidden publicly; publish only after clinical review.
- **FAQs** — add/edit/delete, sort order, active on/off, per region.
- **Pages & content** — edit page texts by key (`about`, `how-it-works`,
  `home.how-it-works`, `home.cta`).
- **Users** — every account: change role (customer/counselor/admin),
  disable/enable sign-in, delete. You cannot demote, disable or delete
  yourself or the last remaining admin. Passwords are never shown.
- **Waitlist / Tickets** — waitlist sign-ups and contact-form messages,
  with status tracking and delete.
- **Payments** — connect your PayPal merchant (Client ID/Secret entered
  here, secret encrypted + write-only, sandbox/live, test connection,
  disconnect, webhook URL/ID) and bank-transfer details (IBAN validated,
  instructions, pending-order expiry). Enabled methods are offered at
  checkout for the customer to choose.
- **Orders** — PayPal + bank-transfer orders with method/status filters
  and detail view: mark bank transfers paid (activates the plan), cancel,
  mark refunded, refund via PayPal, admin notes, delete.
- **Audit log** — who changed what, when (never message content/passwords).
- **Backup** — download the full site data as one JSON file, or restore a
  previous backup. Backups never include user accounts, passwords or
  payment credentials (PayPal secret / bank details live in a separate
  `payments.json`), and restoring never overwrites them.

Data lives in `data/site.json` next to `data/users.json` (or `AUTH_DATA_DIR`
if set), seeded from the code defaults on first run. Same persistence
caveat as accounts: set `AUTH_DATA_DIR` to a persistent path on Hostinger,
download backups regularly, and move to Supabase for production (the
`lib/site-data.ts` functions are the swap seam). Every `/api/admin/*`
route re-checks the admin session server-side (401 signed out, 403
non-admin).

## Configure other integrations
Copy `.env.example` to `.env.local` and fill in:
- `RESEND_API_KEY`, `EMAIL_FROM` for generic transactional email (never clinical content).
  The contact form stores tickets in Supabase, or emails them via Resend; with
  neither connected it returns an honest 503.
- Stripe keys are optional (alternative merchant); PayPal is primary.
- `NEXT_PUBLIC_SITE_URL` for canonical/hreflang/sitemap URLs and PayPal return URLs.

## Deploy
This is a Node.js app (not static hosting):
- **Hostinger:** use a plan with Node.js support (hPanel → Websites → Node.js), connect the
  GitHub repo `sacqa/calmwords`, build command `npm run build`, start command `npm start`,
  set the environment variables above, and point the domain at the app. Shared plans without Node.js cannot run this codebase.
- **Any Node host / VPS:** `npm ci && npm run build && npm start` behind HTTPS.

## Go-live checklist (read before taking real payments)
See `docs/production-readiness.md` and `docs/security-launch-checklist.md`. In short:
- [ ] PayPal sandbox purchase verified end to end, then live credentials + webhook set
- [ ] Real, credential-verified counselors onboarded — the counselor pool is empty
      on purpose, matching waitlists and checkout refuses payment until verified
      counselors exist in the database and are approved
- [ ] Supabase project live (migrations applied, RLS checked) so messaging
      and payment records persist (built-in accounts work meanwhile, but
      may not survive a Hostinger redeploy — see Accounts section)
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
