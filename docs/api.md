# API documentation
All routes return JSON. Private routes require auth in production (Supabase session + RLS);
Demo mode is off unless `NEXT_PUBLIC_DEMO_MODE=true`; unconfigured integrations return honest 503s, never fake success.

| Route | Method | Purpose |
|---|---|---|
| `/api/health` | GET | Service + integration status (which adapters are configured) |
| `/api/matching` | POST | Validate intake (Zod), return status + up to 3 matches (slug/name/reasons only) |
| `/api/messages` | GET | List messages for `?conversationId=` (demo store / Supabase RLS in production) |
| `/api/messages` | POST | Send a message (1–8000 chars); labelled demo reply only in demo mode, 503 when messaging is closed |
| `/api/paypal/create-order` | POST | Create PayPal order (server-side amount, plan/region custom_id only); 503 if PayPal not configured |
| `/api/paypal/capture-order` | POST | Capture + verify amount/currency/status, record payment idempotently by order id |
| `/api/webhooks/paypal` | POST | Signature-verified PayPal webhook; `PAYMENT.CAPTURE.COMPLETED` recorded idempotently |
| `/api/checkout` | POST | Optional Stripe Checkout session; 503 if Stripe not configured |
| `/api/webhooks/stripe` | POST | Signature-verified, idempotent webhook handling; entitlement activates only here |
| `/api/contact` | POST | Support ticket creation with validation |

Rules: never put health, intake or message data in PayPal/Stripe metadata, emails, logs or analytics.
