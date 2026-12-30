# Production readiness report (honest status)
## Working now (demo mode, no credentials)
Public US/UK site with regional routes/spelling/currency/pricing, hreflang/canonical metadata,
sitemap/robots/JSON-LD; matching questionnaire + deterministic eligibility-first matching with
waitlist/under-18 paths; customer/counselor/admin dashboards on labelled demo data; messaging UI
with labelled demo replies; API routes with Zod validation; Stripe Checkout + webhook code
(signature verification, idempotency); Supabase client/realtime code; Resend templates;
42-table SQL schema with RLS policies + synthetic seed; 15 draft blog outlines; unit tests.

## Activates with credentials
Supabase auth/DB/realtime/storage, Stripe test→live payments, Resend email. Set env vars per
`.env.example`, apply migrations, configure the Stripe webhook.

## Not done / must not launch without
Real counselor recruitment + credential verification; legal/clinical approval of all draft
policy/clinical copy; vendor agreements for health data; production hardening (rate limiting,
CSP tuning, monitoring, backups restore test); full E2E (Playwright) suite — unit tests cover
matching/pricing/validation/entitlement today; independent accessibility and security audits.
Clinical service stays disabled until the checklist in `security-launch-checklist.md` passes.
