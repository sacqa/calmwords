create extension if not exists pgcrypto;
-- CalmWords schema. Sensitive clinical data is separated from ordinary account data.
-- RLS is enabled on every table; policies below cover the critical participant-only paths.
create table roles (id uuid primary key default gen_random_uuid(), name text unique not null);
create table permissions (id uuid primary key default gen_random_uuid(), name text unique not null);
create table role_permissions (role_id uuid references roles(id) on delete cascade,
  permission_id uuid references permissions(id) on delete cascade, primary key (role_id, permission_id));
create table profiles (id uuid primary key, email text unique not null, display_name text,
  region text check (region in ('us','uk')), jurisdiction text, date_of_birth_confirmed_18 boolean default false,
  created_at timestamptz not null default now());
create table user_roles (user_id uuid references profiles(id) on delete cascade,
  role_id uuid references roles(id) on delete cascade, primary key (user_id, role_id));
create table counselors (id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles(id), slug text unique not null, title text, approach text,
  gender text, capacity int not null default 20 check (capacity > 0), approved boolean not null default false,
  created_at timestamptz not null default now());
create table counselor_credentials (id uuid primary key default gen_random_uuid(),
  counselor_id uuid references counselors(id) on delete cascade, kind text not null,
  status text not null default 'pending' check (status in ('pending','verified','rejected','expired')),
  verified_at timestamptz, expires_at timestamptz, document_path text);
create table counselor_jurisdictions (counselor_id uuid references counselors(id) on delete cascade,
  region text not null, jurisdiction text not null, primary key (counselor_id, region, jurisdiction));
create table counselor_availability (id uuid primary key default gen_random_uuid(),
  counselor_id uuid references counselors(id) on delete cascade, weekday int check (weekday between 0 and 6),
  starts_at time, ends_at time, timezone text not null default 'UTC', holiday_on date);
create table specialties (id uuid primary key default gen_random_uuid(), name text unique not null);
create table counselor_specialties (counselor_id uuid references counselors(id) on delete cascade,
  specialty_id uuid references specialties(id) on delete cascade, primary key (counselor_id, specialty_id));
create table intake_responses (id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id), region text, jurisdiction text, language text,
  concerns text[] not null default '{}', preferences jsonb not null default '{}',
  consent boolean not null default false, created_at timestamptz not null default now());
create table matching_results (id uuid primary key default gen_random_uuid(),
  intake_id uuid references intake_responses(id) on delete cascade,
  counselor_id uuid references counselors(id), score numeric, reasons text[] default '{}',
  created_at timestamptz not null default now());
create table client_assignments (id uuid primary key default gen_random_uuid(),
  customer_id uuid references profiles(id), counselor_id uuid references counselors(id),
  status text not null default 'active' check (status in ('active','ended','reassignment_requested')),
  started_at timestamptz not null default now(), ended_at timestamptz);
create table conversations (id uuid primary key default gen_random_uuid(),
  assignment_id uuid references client_assignments(id), created_at timestamptz not null default now());
create table conversation_participants (conversation_id uuid references conversations(id) on delete cascade,
  user_id uuid references profiles(id), role text not null, primary key (conversation_id, user_id));
create table messages (id uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id) on delete cascade,
  author_id uuid references profiles(id), body text not null check (char_length(body) between 1 and 8000),
  client_dedupe_key text, created_at timestamptz not null default now(),
  unique (conversation_id, client_dedupe_key));
create table message_receipts (message_id uuid references messages(id) on delete cascade,
  user_id uuid references profiles(id), read_at timestamptz, primary key (message_id, user_id));
create table clinical_notes (id uuid primary key default gen_random_uuid(),
  counselor_id uuid references counselors(id), customer_id uuid references profiles(id),
  body text not null, created_at timestamptz not null default now());
create table appointments (id uuid primary key default gen_random_uuid(),
  assignment_id uuid references client_assignments(id), starts_at timestamptz, ends_at timestamptz,
  kind text not null default 'live_text', status text not null default 'scheduled');
create table plans (id text primary key, name text not null, days int not null,
  reply_rhythm text, features text[] default '{}', active boolean not null default true);
create table regional_prices (plan_id text references plans(id) on delete cascade,
  region text not null, currency text not null, amount_cents int not null check (amount_cents >= 0),
  primary key (plan_id, region));
create table subscriptions (id uuid primary key default gen_random_uuid(),
  customer_id uuid references profiles(id), plan_id text references plans(id), region text,
  stripe_subscription_id text unique, status text not null,
  current_period_end timestamptz, created_at timestamptz not null default now());
create table entitlements (id uuid primary key default gen_random_uuid(),
  customer_id uuid references profiles(id), subscription_id uuid references subscriptions(id),
  active boolean not null default false, valid_until timestamptz);
create table payments (id uuid primary key default gen_random_uuid(),
  customer_id uuid references profiles(id), stripe_payment_id text unique,
  amount_cents int, currency text, status text, created_at timestamptz not null default now());
create table invoices (id uuid primary key default gen_random_uuid(),
  customer_id uuid references profiles(id), stripe_invoice_id text unique,
  amount_cents int, currency text, status text, hosted_url text, created_at timestamptz not null default now());
create table refunds (id uuid primary key default gen_random_uuid(),
  payment_id uuid references payments(id), stripe_refund_id text unique,
  amount_cents int, reason text, created_at timestamptz not null default now());
create table webhook_events (id text primary key, type text not null,
  processed_at timestamptz not null default now());
create table notifications (id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id), kind text not null, read_at timestamptz,
  created_at timestamptz not null default now());
create table consent_records (id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id), kind text not null, version text not null,
  granted boolean not null, created_at timestamptz not null default now());
create table support_tickets (id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id), email text, topic text, body text,
  status text not null default 'open', created_at timestamptz not null default now());
create table safety_incidents (id uuid primary key default gen_random_uuid(),
  assignment_id uuid references client_assignments(id), reported_by uuid references profiles(id),
  summary text, status text not null default 'open', created_at timestamptz not null default now());
create table audit_logs (id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id), action text not null, target text,
  created_at timestamptz not null default now());
create table data_requests (id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id), kind text check (kind in ('access','deletion','export')),
  status text not null default 'open', created_at timestamptz not null default now());
create table authors (id uuid primary key default gen_random_uuid(), name text not null, bio text);
create table blog_categories (id uuid primary key default gen_random_uuid(), name text unique not null);
create table blog_posts (id uuid primary key default gen_random_uuid(),
  slug text unique not null, title text not null, body text, status text not null default 'draft'
  check (status in ('draft','in_review','published')), region text,
  author_id uuid references authors(id), category_id uuid references blog_categories(id),
  seo_title text, meta_description text, canonical_url text,
  published_at timestamptz, last_reviewed_at timestamptz, created_at timestamptz not null default now());
create table clinical_reviews (id uuid primary key default gen_random_uuid(),
  blog_post_id uuid references blog_posts(id) on delete cascade, reviewer text,
  status text not null default 'pending', reviewed_at timestamptz);
create table seo_metadata (id uuid primary key default gen_random_uuid(),
  path text unique not null, title text, description text, canonical_url text);
create table redirects (id uuid primary key default gen_random_uuid(),
  from_path text unique not null, to_path text not null, permanent boolean not null default true);
create table faqs (id uuid primary key default gen_random_uuid(),
  region text, question text not null, answer text not null, sort int default 0);
create table site_settings (key text primary key, value jsonb not null);
create index idx_messages_conversation on messages (conversation_id, created_at);
create index idx_assignments_customer on client_assignments (customer_id, status);
create index idx_assignments_counselor on client_assignments (counselor_id, status);
create index idx_subscriptions_customer on subscriptions (customer_id, status);
create index idx_blog_posts_status on blog_posts (status, published_at);
create index idx_audit_created on audit_logs (created_at desc);
-- Row-level security: enable everywhere, then grant the narrow participant paths.
alter table roles enable row level security;
alter table permissions enable row level security;
alter table role_permissions enable row level security;
alter table profiles enable row level security;
alter table user_roles enable row level security;
alter table counselors enable row level security;
alter table counselor_credentials enable row level security;
alter table counselor_jurisdictions enable row level security;
alter table counselor_availability enable row level security;
alter table specialties enable row level security;
alter table counselor_specialties enable row level security;
alter table intake_responses enable row level security;
alter table matching_results enable row level security;
alter table client_assignments enable row level security;
alter table conversations enable row level security;
alter table conversation_participants enable row level security;
alter table messages enable row level security;
alter table message_receipts enable row level security;
alter table clinical_notes enable row level security;
alter table appointments enable row level security;
alter table plans enable row level security;
alter table regional_prices enable row level security;
alter table subscriptions enable row level security;
alter table entitlements enable row level security;
alter table payments enable row level security;
alter table invoices enable row level security;
alter table refunds enable row level security;
alter table webhook_events enable row level security;
alter table notifications enable row level security;
alter table consent_records enable row level security;
alter table support_tickets enable row level security;
alter table safety_incidents enable row level security;
alter table audit_logs enable row level security;
alter table data_requests enable row level security;
alter table authors enable row level security;
alter table blog_categories enable row level security;
alter table blog_posts enable row level security;
alter table clinical_reviews enable row level security;
alter table seo_metadata enable row level security;
alter table redirects enable row level security;
alter table faqs enable row level security;
alter table site_settings enable row level security;

-- Public read: approved counselor profiles, plans/prices, published articles, FAQs.
create policy counselors_public_read on counselors for select using (approved = true);
create policy plans_public_read on plans for select using (active = true);
create policy prices_public_read on regional_prices for select using (true);
create policy blog_public_read on blog_posts for select using (status = 'published');
create policy faqs_public_read on faqs for select using (true);
-- Own profile.
create policy profiles_own on profiles for all using (id = auth.uid()) with check (id = auth.uid());
-- Messages: participants only. No routine admin read policy exists by design.
create policy messages_participants_read on messages for select using (
  exists (select 1 from conversation_participants cp
          where cp.conversation_id = messages.conversation_id and cp.user_id = auth.uid()));
create policy messages_participants_insert on messages for insert with check (
  author_id = auth.uid() and exists (select 1 from conversation_participants cp
          where cp.conversation_id = messages.conversation_id and cp.user_id = auth.uid()));
create policy participants_own_read on conversation_participants for select using (user_id = auth.uid());
-- Clinical notes: owning counselor only.
create policy notes_counselor_only on clinical_notes for all using (
  exists (select 1 from counselors c where c.id = clinical_notes.counselor_id and c.profile_id = auth.uid()))
  with check (exists (select 1 from counselors c where c.id = clinical_notes.counselor_id and c.profile_id = auth.uid()));
-- Billing: own rows only. Writes happen via service role from verified Stripe webhooks.
create policy subscriptions_own_read on subscriptions for select using (customer_id = auth.uid());
create policy invoices_own_read on invoices for select using (customer_id = auth.uid());
create policy entitlements_own_read on entitlements for select using (customer_id = auth.uid());
-- Intake, consent, data requests, notifications, tickets: own rows.
create policy intake_own on intake_responses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy consent_own on consent_records for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy data_requests_own on data_requests for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_own on notifications for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy tickets_own on support_tickets for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Retention/deletion workflows and staff role policies are added with qualified review;
-- service-role access must stay server-side only.
