-- Milestone 1: sites and domains.
--
-- RLS is enabled on both tables with no policies, and table privileges are
-- revoked from the API roles, so anon and authenticated users have no direct
-- access. Owner policies and column grants arrive in Milestone 2. Until then,
-- only server code using the secret key (service_role) can read or write.

-- Keep in sync with lib/reserved.ts (a test checks this).
create or replace function public.is_reserved_subdomain(value text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select value = any (array[
    'www', 'app', 'api', 'admin', 'mail', 'support', 'help', 'billing',
    'status', 'login', 'auth', 'blog', 'docs', 'cdn', 'assets', 'static'
  ]);
$$;

create table public.sites (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  -- 3 to 40 characters: lowercase letters, numbers and hyphens,
  -- no leading or trailing hyphen.
  subdomain text not null unique
    check (subdomain ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$')
    check (not public.is_reserved_subdomain(subdomain)),
  draft_theme jsonb not null default '{}'::jsonb,
  published_theme jsonb,
  status text not null default 'active' check (status in ('active', 'suspended')),
  -- Null means the site is not published (never published, or unpublished).
  published_at timestamptz,
  first_published_at timestamptz
);

create index sites_owner_id_idx on public.sites (owner_id);

create table public.domains (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  site_id uuid not null references public.sites (id) on delete cascade,
  -- Normalized: lowercase ASCII (punycode), no port, no trailing dot.
  hostname text not null unique
    check (hostname = lower(hostname))
    check (hostname ~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$')
    check (char_length(hostname) <= 253),
  role text not null check (role in ('primary', 'redirect')),
  status text not null default 'pending_verification'
    check (status in ('pending_verification', 'pending_dns', 'active', 'error', 'disabled')),
  -- The records to show the customer, as returned by the domain provider.
  dns_records jsonb not null default '[]'::jsonb,
  last_checked_at timestamptz,
  last_error text,
  -- Set when a subscription ends: the domain is disabled after this time.
  disable_after timestamptz
);

create index domains_site_id_idx on public.domains (site_id);
create unique index domains_one_primary_per_site on public.domains (site_id) where role = 'primary';

alter table public.sites enable row level security;
alter table public.domains enable row level security;

revoke all on table public.sites from anon, authenticated;
revoke all on table public.domains from anon, authenticated;
