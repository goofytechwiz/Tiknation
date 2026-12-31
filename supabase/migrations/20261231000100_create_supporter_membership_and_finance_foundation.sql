create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists public.membership_entitlements (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tier text not null default 'free' check (tier in ('free','supporter')),
  status text not null default 'inactive' check (status in ('active','inactive','past_due','cancelled')),
  source text not null default 'comp' check (source in ('comp','processor')),
  provider_name text,
  provider_customer_ref text,
  provider_subscription_ref text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint membership_entitlements_supporter_requires_source check (tier <> 'supporter' or source in ('comp','processor'))
);

alter table public.membership_entitlements enable row level security;
revoke all on table public.membership_entitlements from anon, authenticated;
grant select on table public.membership_entitlements to authenticated;
drop policy if exists "Users can read their own membership entitlement" on public.membership_entitlements;
create policy "Users can read their own membership entitlement"
  on public.membership_entitlements
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create index if not exists membership_entitlements_status_period_idx
  on public.membership_entitlements(status, current_period_end);

create table if not exists private.platform_finance_ledger (
  id uuid primary key default gen_random_uuid(),
  event_key text not null unique,
  direction text not null check (direction in ('income','expense')),
  event_type text not null check (event_type in ('payment','refund','processor_fee','creator_payout','age_verification','hosting','moderation','other')),
  amount_cents bigint not null check (amount_cents > 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'posted' check (status in ('pending','posted','void')),
  supporter_user_id uuid references auth.users(id) on delete set null,
  creator_user_id uuid references auth.users(id) on delete set null,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  note text check (note is null or char_length(note) <= 500)
);

create index if not exists platform_finance_ledger_posted_at_idx
  on private.platform_finance_ledger(status, occurred_at desc);

alter table private.platform_finance_ledger enable row level security;
revoke all on table private.platform_finance_ledger from public, anon, authenticated;
grant select, insert, update on table private.platform_finance_ledger to service_role;

create table if not exists private.platform_funding_controls (
  singleton boolean primary key default true check (singleton),
  reserve_floor_cents bigint not null default 0 check (reserve_floor_cents >= 0),
  monthly_spend_cap_cents bigint not null default 0 check (monthly_spend_cap_cents >= 0),
  age_verification_funding_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table private.platform_funding_controls enable row level security;
revoke all on table private.platform_funding_controls from public, anon, authenticated;
grant select, insert, update on table private.platform_funding_controls to service_role;

insert into private.platform_funding_controls(singleton)
values (true)
on conflict (singleton) do nothing;
