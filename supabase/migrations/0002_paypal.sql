-- PayPal as primary payment merchant. Run after 0001_init.sql.
-- Payments/subscriptions gain provider columns; provider_payment_id is the
-- idempotency key for capture + webhook recording.
alter table payments add column if not exists provider text not null default 'stripe';
alter table payments add column if not exists provider_payment_id text;
alter table payments add column if not exists plan_id text;
alter table payments add column if not exists region text;
create unique index if not exists payments_provider_payment_id_key
  on payments (provider_payment_id) where provider_payment_id is not null;
alter table subscriptions add column if not exists provider text not null default 'stripe';
alter table subscriptions add column if not exists provider_subscription_id text;
create unique index if not exists subscriptions_provider_subscription_id_key
  on subscriptions (provider_subscription_id) where provider_subscription_id is not null;
