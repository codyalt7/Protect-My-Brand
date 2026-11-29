-- ProtectMyBrand: initial schema (design, 29 Nov 2026). See docs/flows.md.
-- Every table has row-level security on and no public policies: only the
-- service role (server-side flows) reads and writes. Never expose the service
-- role key in browser code.

create extension if not exists pgcrypto;

-- People who requested an audit or bought a plan.
create table public.people (
  id               uuid primary key default gen_random_uuid(),
  email            text not null unique,
  first_name       text,
  created_at       timestamptz not null default now(),
  marketing_opt_in boolean not null default false,
  unsubscribed_at  timestamptz
);

-- One row per scan. `report` holds the report-kit JSON (schema/audit-report.schema.json).
create table public.audits (
  id                uuid primary key default gen_random_uuid(),
  person_id         uuid references public.people(id) on delete set null,
  submission_id     text unique,             -- intake submission_id from the site form
  subject_name      text not null,
  audit_type        text not null check (audit_type in ('personal', 'business')),
  status            text not null default 'requested' check (status in ('requested', 'confirmed', 'scanning', 'completed', 'failed')),
  report            jsonb,
  reputation_score  smallint,
  visibility_score  smallint,
  recommended_plan  text,
  recommended_rule  text,
  created_at        timestamptz not null default now(),
  completed_at      timestamptz
);
create index on public.audits (person_id);

-- Rendered reports. PDFs live in the private storage bucket `reports`.
create table public.reports (
  id           uuid primary key default gen_random_uuid(),
  audit_id     uuid not null references public.audits(id) on delete cascade,
  pdf_path     text not null,               -- storage path, served only through short-lived signed URLs
  sent_at      timestamptz,
  created_at   timestamptz not null default now()
);

-- Whop checkout configurations created for a report's plan options.
create table public.checkout_links (
  id                      uuid primary key default gen_random_uuid(),
  audit_id                uuid references public.audits(id) on delete set null,
  whop_checkout_config_id text unique,
  plan_name               text not null,
  role                    text not null check (role in ('recommended', 'upgrade', 'protect', 'bundle', 'post_purchase')),
  purchase_url            text not null,
  created_at              timestamptz not null default now()
);

-- Payments from Whop.
create table public.orders (
  id               uuid primary key default gen_random_uuid(),
  person_id        uuid references public.people(id) on delete set null,
  audit_id         uuid references public.audits(id) on delete set null,
  whop_payment_id  text unique not null,
  whop_membership_id text,
  plan_name        text,
  amount_cents     integer,
  currency         text,
  status           text not null,             -- succeeded, failed, refunded, disputed
  created_at       timestamptz not null default now()
);
create index on public.orders (person_id);

-- Recurring plans (Whop memberships).
create table public.memberships (
  id                    uuid primary key default gen_random_uuid(),
  person_id             uuid references public.people(id) on delete set null,
  whop_membership_id    text unique not null,
  plan_name             text,
  status                text not null,         -- active, past_due, canceled, ended
  cancel_at_period_end  boolean not null default false,
  renews_at             timestamptz,
  updated_at            timestamptz not null default now()
);

-- Emails sent through Resend, with delivery events.
create table public.email_events (
  id                 uuid primary key default gen_random_uuid(),
  person_id          uuid references public.people(id) on delete set null,
  audit_id           uuid references public.audits(id) on delete set null,
  resend_message_id  text,
  kind               text not null,            -- confirm, report, onboarding, followup_d2, followup_d5, protect_offer, recovery
  status             text not null default 'queued', -- queued, sent, delivered, bounced, complained
  created_at         timestamptz not null default now()
);

-- Calls booked with Branden.
create table public.bookings (
  id          uuid primary key default gen_random_uuid(),
  person_id   uuid references public.people(id) on delete set null,
  audit_id    uuid references public.audits(id) on delete set null,
  provider_id text unique,
  starts_at   timestamptz,
  status      text not null default 'booked',
  created_at  timestamptz not null default now()
);

-- Raw webhook deliveries, so a retried delivery is processed once.
create table public.webhook_events (
  id           text primary key,              -- webhook-id header (Whop, Resend) or provider event id
  source       text not null,                 -- whop, resend, booking, scanner
  type         text not null,
  received_at  timestamptz not null default now(),
  payload      jsonb not null
);

alter table public.people          enable row level security;
alter table public.audits          enable row level security;
alter table public.reports         enable row level security;
alter table public.checkout_links  enable row level security;
alter table public.orders          enable row level security;
alter table public.memberships     enable row level security;
alter table public.email_events    enable row level security;
alter table public.bookings        enable row level security;
alter table public.webhook_events  enable row level security;

-- Private bucket for report PDFs (no public access).
insert into storage.buckets (id, name, public) values ('reports', 'reports', false)
on conflict (id) do nothing;
