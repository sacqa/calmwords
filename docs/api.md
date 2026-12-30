# API documentation
All routes return JSON. Unconfigured integrations return honest 503s, never fake success.
There is no sample-data mode.

| Route | Method | Purpose |
|---|---|---|
| `/api/health` | GET | Service + integration status (which adapters are configured) |
| `/api/auth/session` | POST | Verify a Supabase access token server-side, resolve role (ADMIN_EMAILS / user_roles), set the signed httpOnly dashboard session cookie |
| `/api/auth/session` | DELETE | Clear the dashboard session cookie (logout) |
| `/api/matching` | POST | Validate intake (Zod), return status + up to 3 matches (slug/name/reasons only); waitlist while no verified counselor is onboarded |
| `/api/messages` | GET | List messages for `?conversationId=` — Bearer token required, Supabase RLS participant-only |
| `/api/messages` | POST | Send a message (1–8000 chars) as the signed-in participant; 503 when messaging is not configured, never a fabricated reply |
| `/api/paypal/create-order` | POST | Create PayPal order (server-side amount, plan/region custom_id only); 503 if PayPal not configured, 409 if no verified counselor can be matched (no charge) |
| `/api/paypal/capture-order` | POST | Capture + verify amount/currency/status, record payment idempotently by order id |
| `/api/webhooks/paypal` | POST | Signature-verified PayPal webhook; `PAYMENT.CAPTURE.COMPLETED` recorded idempotently |
| `/api/checkout` | POST | Optional Stripe Checkout session; 503 if Stripe not configured, 409 if no verified counselor can be matched |
| `/api/webhooks/stripe` | POST | Signature-verified, idempotent webhook handling; entitlement activates only here |
| `/api/contact` | POST | Support ticket stored in Supabase (or emailed via Resend); 503 if neither is connected |

Rules: never put health, intake or message data in PayPal/Stripe metadata, emails, logs or analytics.
