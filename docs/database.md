# Database
PostgreSQL via Supabase. Migration: `supabase/migrations/0001_init.sql` (42 tables, indexes,
constraints, RLS enabled on every table). Seed: `supabase/seed.sql` (live reference data only — roles, plans, prices, specialties, settings; no people).

```mermaid
erDiagram
  profiles ||--o{ user_roles : has
  roles ||--o{ user_roles : grants
  profiles ||--o| counselors : "may be"
  counselors ||--o{ counselor_credentials : verified_by
  counselors ||--o{ counselor_jurisdictions : eligible_in
  counselors ||--o{ counselor_availability : works
  counselors }o--o{ specialties : counselor_specialties
  profiles ||--o{ intake_responses : submits
  intake_responses ||--o{ matching_results : produces
  profiles ||--o{ client_assignments : customer
  counselors ||--o{ client_assignments : counselor
  client_assignments ||--|| conversations : opens
  conversations ||--o{ conversation_participants : includes
  conversations ||--o{ messages : contains
  messages ||--o{ message_receipts : read_by
  counselors ||--o{ clinical_notes : writes
  plans ||--o{ regional_prices : priced
  profiles ||--o{ subscriptions : subscribes
  subscriptions ||--o{ entitlements : activates
  profiles ||--o{ payments : pays
  profiles ||--o{ invoices : billed
  blog_posts ||--o{ clinical_reviews : reviewed_by
  authors ||--o{ blog_posts : writes
```
Key policies: messages are participant-only (no routine admin read), clinical notes are
counselor-only, billing rows are own-read with service-role writes from verified webhooks,
published content/plans/approved counselors are public-read.
