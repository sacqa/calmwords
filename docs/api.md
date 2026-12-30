# API documentation
All routes return JSON. Private routes require auth in production (Supabase session + RLS);
demo adapters are labelled in responses.

| Route | Method | Purpose |
|---|---|---|
| `/api/health` | GET | Service + integration status (which adapters are configured) |
| `/api/matching` | POST | Validate intake (Zod), return status + up to 3 matches (slug/name/reasons only) |
| `/api/messages` | GET | List messages for `?conversationId=` (demo store / Supabase RLS in production) |
| `/api/messages` | POST | Send a message (1–8000 chars); demo mode returns a labelled demo reply |
| `/api/checkout` | POST | Stripe Checkout session (test mode) or labelled demo response; metadata = plan/region only |
| `/api/webhooks/stripe` | POST | Signature-verified, idempotent webhook handling; entitlement activates only here |
| `/api/contact` | POST | Support ticket creation with validation |

Rules: never put health, intake or message data in Stripe metadata, emails, logs or analytics.
