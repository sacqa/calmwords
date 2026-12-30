# Production readiness report (honest status)
## Working now (no credentials configured)
Public US/UK site with regional routes/spelling/currency/pricing, hreflang/canonical metadata,
sitemap/robots/JSON-LD; matching questionnaire with deterministic eligibility-first logic that
returns an honest waitlist until verified counselors exist; customer/counselor/admin dashboards
showing real database rows or honest empty states; messaging backed by Supabase RLS with no
fabricated replies; PayPal Orders create/capture/webhook and optional Stripe Checkout code
(signature verification, idempotency, checkout blocked with 409 while no verified counselor can
be matched); server-verified signed session cookie with role routing (admin/counselor/customer);
42-table SQL schema with RLS policies + live reference seed; 15 draft blog outlines; unit tests.

## Activates with credentials
Supabase auth/DB/realtime/storage (accounts, admin dashboard, messaging, tickets, payment
records), PayPal sandbox→live payments, Resend email. Set env vars per `.env.example`, apply
migrations 0001 + 0002, run the seed, configure the PayPal webhook.

## Not done / must not launch without
Real counselor recruitment + credential verification (the counselor pool is empty on purpose —
matching waitlists and checkout refuses payment until verified counselors are onboarded);
legal/clinical approval of all draft policy/clinical copy; vendor agreements for health data;
production hardening (rate limiting, CSP tuning, monitoring, backups restore test); full E2E
(Playwright) suite; independent accessibility and security audits.
Clinical service stays disabled until the checklist in `security-launch-checklist.md` passes.
