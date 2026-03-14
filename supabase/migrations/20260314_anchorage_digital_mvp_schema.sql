-- Anchorage Digital MVP - Initial Institutional Custody Schema
-- Run in Supabase SQL Editor

begin;

-- Required for gen_random_uuid()
create extension if not exists pgcrypto;

-- =====================================================
-- Tables
-- =====================================================

create table if not exists public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country text not null,
  kyc_status text not null default 'pending' check (kyc_status in ('pending', 'approved', 'rejected')),
  tier text not null default 'standard',
  created_at timestamptz not null default now()
);

create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  institution_id uuid not null references public.institutions (id) on delete cascade,
  role text not null check (role in ('admin', 'trader', 'viewer')),
  mfa_enabled boolean not null default false,
  full_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  chain text not null check (chain in ('BTC', 'ETH')),
  address text not null unique,
  type text not null check (type in ('hot', 'cold')),
  provider_ref text,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets (id) on delete cascade,
  symbol text not null,
  balance numeric(36,18) not null default 0,
  last_updated timestamptz not null default now(),
  constraint assets_balance_non_negative check (balance >= 0)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets (id) on delete cascade,
  type text not null check (type in ('deposit', 'withdrawal', 'internal')),
  amount numeric(36,18) not null check (amount > 0),
  fee numeric(36,18) not null default 0 check (fee >= 0),
  status text not null check (status in ('pending', 'confirmed', 'failed')),
  tx_hash text,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete restrict,
  side text not null check (side in ('buy', 'sell')),
  asset_pair text not null,
  quantity numeric(36,18) not null check (quantity > 0),
  price numeric(36,18) not null check (price > 0),
  status text not null check (status in ('pending', 'filled', 'cancelled')),
  provider_ref text,
  created_at timestamptz not null default now()
);

create table if not exists public.kyc_records (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  provider text not null,
  provider_ref text,
  status text not null,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  user_id uuid references public.users (id) on delete set null,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  name text not null,
  key_hash text not null unique,
  scopes text[] not null default '{}',
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.portfolio_snapshots (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  total_aum_usd numeric(20,2) not null default 0,
  btc_value numeric(20,2) not null default 0,
  eth_value numeric(20,2) not null default 0,
  snapshot_at timestamptz not null default now()
);

-- =====================================================
-- Indexes
-- =====================================================

create index if not exists idx_users_institution_id on public.users (institution_id);
create index if not exists idx_users_role on public.users (role);

create index if not exists idx_wallets_institution_id on public.wallets (institution_id);
create index if not exists idx_wallets_chain on public.wallets (chain);
create index if not exists idx_wallets_status on public.wallets (status);

create index if not exists idx_assets_wallet_id on public.assets (wallet_id);
create index if not exists idx_assets_symbol on public.assets (symbol);

create index if not exists idx_transactions_wallet_id on public.transactions (wallet_id);
create index if not exists idx_transactions_status on public.transactions (status);
create index if not exists idx_transactions_created_at on public.transactions (created_at desc);
create index if not exists idx_transactions_tx_hash on public.transactions (tx_hash);

create index if not exists idx_orders_institution_id on public.orders (institution_id);
create index if not exists idx_orders_user_id on public.orders (user_id);
create index if not exists idx_orders_status on public.orders (status);
create index if not exists idx_orders_created_at on public.orders (created_at desc);

create index if not exists idx_kyc_records_institution_id on public.kyc_records (institution_id);
create index if not exists idx_kyc_records_provider_ref on public.kyc_records (provider_ref);
create index if not exists idx_kyc_records_updated_at on public.kyc_records (updated_at desc);

create index if not exists idx_audit_logs_institution_id on public.audit_logs (institution_id);
create index if not exists idx_audit_logs_user_id on public.audit_logs (user_id);
create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);

create index if not exists idx_api_keys_institution_id on public.api_keys (institution_id);
create index if not exists idx_api_keys_last_used_at on public.api_keys (last_used_at desc);

create index if not exists idx_portfolio_snapshots_institution_id on public.portfolio_snapshots (institution_id);
create index if not exists idx_portfolio_snapshots_snapshot_at on public.portfolio_snapshots (snapshot_at desc);

-- =====================================================
-- Auth helper functions for RLS
-- =====================================================

create or replace function public.current_institution_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select u.institution_id
  from public.users u
  where u.id = auth.uid()
  limit 1;
$$;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select u.role
  from public.users u
  where u.id = auth.uid()
  limit 1;
$$;

create or replace function public.is_current_user_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

-- =====================================================
-- Enable RLS
-- =====================================================

alter table public.institutions enable row level security;
alter table public.users enable row level security;
alter table public.wallets enable row level security;
alter table public.assets enable row level security;
alter table public.transactions enable row level security;
alter table public.orders enable row level security;
alter table public.kyc_records enable row level security;
alter table public.audit_logs enable row level security;
alter table public.api_keys enable row level security;
alter table public.portfolio_snapshots enable row level security;

-- =====================================================
-- Policies: institutions
-- =====================================================

drop policy if exists institutions_select_own on public.institutions;
create policy institutions_select_own
on public.institutions
for select
using (id = public.current_institution_id());

drop policy if exists institutions_insert_own on public.institutions;
create policy institutions_insert_own
on public.institutions
for insert
with check (id = public.current_institution_id());

drop policy if exists institutions_update_own on public.institutions;
create policy institutions_update_own
on public.institutions
for update
using (id = public.current_institution_id())
with check (id = public.current_institution_id());

-- =====================================================
-- Policies: users
-- =====================================================

drop policy if exists users_select_same_institution on public.users;
create policy users_select_same_institution
on public.users
for select
using (institution_id = public.current_institution_id());

drop policy if exists users_insert_same_institution on public.users;
create policy users_insert_same_institution
on public.users
for insert
with check (institution_id = public.current_institution_id());

drop policy if exists users_update_same_institution on public.users;
create policy users_update_same_institution
on public.users
for update
using (institution_id = public.current_institution_id())
with check (institution_id = public.current_institution_id());

-- =====================================================
-- Policies: wallets
-- =====================================================

drop policy if exists wallets_select_same_institution on public.wallets;
create policy wallets_select_same_institution
on public.wallets
for select
using (institution_id = public.current_institution_id());

drop policy if exists wallets_insert_same_institution on public.wallets;
create policy wallets_insert_same_institution
on public.wallets
for insert
with check (institution_id = public.current_institution_id());

drop policy if exists wallets_update_same_institution on public.wallets;
create policy wallets_update_same_institution
on public.wallets
for update
using (institution_id = public.current_institution_id())
with check (institution_id = public.current_institution_id());

-- =====================================================
-- Policies: assets (through wallet -> institution)
-- =====================================================

drop policy if exists assets_select_same_institution on public.assets;
create policy assets_select_same_institution
on public.assets
for select
using (
  exists (
    select 1
    from public.wallets w
    where w.id = assets.wallet_id
      and w.institution_id = public.current_institution_id()
  )
);

drop policy if exists assets_insert_same_institution on public.assets;
create policy assets_insert_same_institution
on public.assets
for insert
with check (
  exists (
    select 1
    from public.wallets w
    where w.id = assets.wallet_id
      and w.institution_id = public.current_institution_id()
  )
);

drop policy if exists assets_update_same_institution on public.assets;
create policy assets_update_same_institution
on public.assets
for update
using (
  exists (
    select 1
    from public.wallets w
    where w.id = assets.wallet_id
      and w.institution_id = public.current_institution_id()
  )
)
with check (
  exists (
    select 1
    from public.wallets w
    where w.id = assets.wallet_id
      and w.institution_id = public.current_institution_id()
  )
);

-- =====================================================
-- Policies: transactions (through wallet -> institution)
-- =====================================================

drop policy if exists transactions_select_same_institution on public.transactions;
create policy transactions_select_same_institution
on public.transactions
for select
using (
  exists (
    select 1
    from public.wallets w
    where w.id = transactions.wallet_id
      and w.institution_id = public.current_institution_id()
  )
);

drop policy if exists transactions_insert_same_institution on public.transactions;
create policy transactions_insert_same_institution
on public.transactions
for insert
with check (
  exists (
    select 1
    from public.wallets w
    where w.id = transactions.wallet_id
      and w.institution_id = public.current_institution_id()
  )
);

drop policy if exists transactions_update_same_institution on public.transactions;
create policy transactions_update_same_institution
on public.transactions
for update
using (
  exists (
    select 1
    from public.wallets w
    where w.id = transactions.wallet_id
      and w.institution_id = public.current_institution_id()
  )
)
with check (
  exists (
    select 1
    from public.wallets w
    where w.id = transactions.wallet_id
      and w.institution_id = public.current_institution_id()
  )
);

-- =====================================================
-- Policies: orders
-- =====================================================

drop policy if exists orders_select_same_institution on public.orders;
create policy orders_select_same_institution
on public.orders
for select
using (institution_id = public.current_institution_id());

drop policy if exists orders_insert_same_institution on public.orders;
create policy orders_insert_same_institution
on public.orders
for insert
with check (
  institution_id = public.current_institution_id()
  and exists (
    select 1
    from public.users u
    where u.id = orders.user_id
      and u.institution_id = public.current_institution_id()
  )
);

drop policy if exists orders_update_same_institution on public.orders;
create policy orders_update_same_institution
on public.orders
for update
using (institution_id = public.current_institution_id())
with check (
  institution_id = public.current_institution_id()
  and exists (
    select 1
    from public.users u
    where u.id = orders.user_id
      and u.institution_id = public.current_institution_id()
  )
);

-- =====================================================
-- Policies: kyc_records
-- =====================================================

drop policy if exists kyc_records_select_same_institution on public.kyc_records;
create policy kyc_records_select_same_institution
on public.kyc_records
for select
using (institution_id = public.current_institution_id());

drop policy if exists kyc_records_insert_same_institution on public.kyc_records;
create policy kyc_records_insert_same_institution
on public.kyc_records
for insert
with check (institution_id = public.current_institution_id());

drop policy if exists kyc_records_update_same_institution on public.kyc_records;
create policy kyc_records_update_same_institution
on public.kyc_records
for update
using (institution_id = public.current_institution_id())
with check (institution_id = public.current_institution_id());

-- =====================================================
-- Policies: audit_logs
-- users can insert own institution logs
-- only admins can select logs in their institution
-- =====================================================

drop policy if exists audit_logs_select_admin_only on public.audit_logs;
create policy audit_logs_select_admin_only
on public.audit_logs
for select
using (
  institution_id = public.current_institution_id()
  and public.is_current_user_admin()
);

drop policy if exists audit_logs_insert_same_institution on public.audit_logs;
create policy audit_logs_insert_same_institution
on public.audit_logs
for insert
with check (
  institution_id = public.current_institution_id()
  and user_id = auth.uid()
);

-- =====================================================
-- Policies: api_keys
-- only admins can manage (select/insert/update/delete)
-- =====================================================

drop policy if exists api_keys_select_admin on public.api_keys;
create policy api_keys_select_admin
on public.api_keys
for select
using (
  institution_id = public.current_institution_id()
  and public.is_current_user_admin()
);

drop policy if exists api_keys_insert_admin on public.api_keys;
create policy api_keys_insert_admin
on public.api_keys
for insert
with check (
  institution_id = public.current_institution_id()
  and public.is_current_user_admin()
);

drop policy if exists api_keys_update_admin on public.api_keys;
create policy api_keys_update_admin
on public.api_keys
for update
using (
  institution_id = public.current_institution_id()
  and public.is_current_user_admin()
)
with check (
  institution_id = public.current_institution_id()
  and public.is_current_user_admin()
);

drop policy if exists api_keys_delete_admin on public.api_keys;
create policy api_keys_delete_admin
on public.api_keys
for delete
using (
  institution_id = public.current_institution_id()
  and public.is_current_user_admin()
);

-- =====================================================
-- Policies: portfolio_snapshots
-- all institution members can SELECT
-- insert/update restricted to same institution members
-- =====================================================

drop policy if exists portfolio_snapshots_select_same_institution on public.portfolio_snapshots;
create policy portfolio_snapshots_select_same_institution
on public.portfolio_snapshots
for select
using (institution_id = public.current_institution_id());

drop policy if exists portfolio_snapshots_insert_same_institution on public.portfolio_snapshots;
create policy portfolio_snapshots_insert_same_institution
on public.portfolio_snapshots
for insert
with check (institution_id = public.current_institution_id());

drop policy if exists portfolio_snapshots_update_same_institution on public.portfolio_snapshots;
create policy portfolio_snapshots_update_same_institution
on public.portfolio_snapshots
for update
using (institution_id = public.current_institution_id())
with check (institution_id = public.current_institution_id());

-- =====================================================
-- Audit function
-- =====================================================

create or replace function public.create_audit_log(
  p_action text,
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_institution_id uuid;
  v_audit_id uuid;
begin
  if v_user_id is null then
    raise exception 'create_audit_log requires an authenticated user';
  end if;

  select u.institution_id
  into v_institution_id
  from public.users u
  where u.id = v_user_id
  limit 1;

  if v_institution_id is null then
    raise exception 'Authenticated user % is not mapped to an institution', v_user_id;
  end if;

  insert into public.audit_logs (
    id,
    institution_id,
    user_id,
    action,
    metadata,
    ip_address,
    created_at
  )
  values (
    gen_random_uuid(),
    v_institution_id,
    v_user_id,
    p_action,
    coalesce(p_metadata, '{}'::jsonb),
    inet_client_addr(),
    now()
  )
  returning id into v_audit_id;

  return v_audit_id;
end;
$$;

grant execute on function public.create_audit_log(text, jsonb) to authenticated;

commit;