-- Milestone 2: the rest of the schema (PRD 7) and the access rules.
--
-- Access model:
--   * anon: no table access at all.
--   * authenticated: may READ rows they own, and may WRITE only "safe" columns
--     (granted column by column below). Status, plan, domain and published
--     fields are never writable by users; server code changes them after an
--     ownership check, using the secret key.
--   * service_role (server code): everything.

-- ---------------------------------------------------------------------------
-- Helper: does the signed-in user own this site?
-- security definer so policies on child tables don't recurse through sites' RLS.
create or replace function public.owns_site(p_site_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.sites s
    where s.id = p_site_id and s.owner_id = (select auth.uid())
  );
$$;

revoke execute on function public.owns_site(uuid) from public, anon;
grant execute on function public.owns_site(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- pages
create table public.pages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  site_id uuid not null references public.sites (id) on delete cascade,
  path text not null
    check (path = '/' or path ~ '^(/[a-z0-9]+(-[a-z0-9]+)*)+$')
    check (char_length(path) <= 200),
  sort_order integer not null default 0,
  -- Draft fields (editable by the owner).
  title text not null default '' check (char_length(title) <= 200),
  meta_description text not null default '' check (char_length(meta_description) <= 500),
  draft_data jsonb not null default '{}'::jsonb,
  draft_version integer not null default 1,
  -- Published fields (written only by the publish function, Milestone 4).
  -- Kept separate so draft edits never leak onto the live site.
  published_title text,
  published_meta_description text,
  published_data jsonb,
  published_at timestamptz,
  unique (site_id, path)
);

create index pages_site_id_idx on public.pages (site_id);

-- ---------------------------------------------------------------------------
-- subscriptions (written only by the Stripe webhook, Milestone 6)
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  status text not null default 'inactive'
    check (status in ('inactive', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused')),
  current_period_end timestamptz
);

-- ---------------------------------------------------------------------------
-- stripe_events (webhook idempotency)
create table public.stripe_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  event_id text not null unique,
  type text not null
);

-- ---------------------------------------------------------------------------
-- form_submissions (written by the public form endpoint, Milestone 5)
create table public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  site_id uuid not null references public.sites (id) on delete cascade,
  page_path text not null check (char_length(page_path) <= 200),
  data jsonb not null,
  is_spam boolean not null default false,
  read_at timestamptz
);

create index form_submissions_site_created_idx on public.form_submissions (site_id, created_at desc);

-- ---------------------------------------------------------------------------
-- abuse_reports (public report form + admin, Milestone 7)
create table public.abuse_reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  site_id uuid references public.sites (id) on delete set null,
  reason text not null check (char_length(reason) <= 100),
  details text check (char_length(details) <= 5000),
  reporter_email text check (char_length(reporter_email) <= 254),
  status text not null default 'open' check (status in ('open', 'reviewed', 'actioned', 'dismissed'))
);

-- ---------------------------------------------------------------------------
-- RLS on everything; start from no access, then grant precisely.
alter table public.pages enable row level security;
alter table public.subscriptions enable row level security;
alter table public.stripe_events enable row level security;
alter table public.form_submissions enable row level security;
alter table public.abuse_reports enable row level security;

revoke all on table public.pages, public.subscriptions, public.stripe_events,
  public.form_submissions, public.abuse_reports from anon, authenticated;
-- sites and domains already had all access revoked in Milestone 1.

-- sites: read own; rename and edit the draft theme only.
grant select on table public.sites to authenticated;
grant update (name, draft_theme) on table public.sites to authenticated;

create policy "Owners read their sites" on public.sites
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Owners update their sites" on public.sites
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- domains: read only.
grant select on table public.domains to authenticated;
create policy "Owners read their domains" on public.domains
  for select to authenticated using (public.owns_site(site_id));

-- pages: read own; add, edit and delete draft pages (not the home page).
grant select on table public.pages to authenticated;
grant insert (site_id, path, sort_order, title, meta_description, draft_data) on table public.pages to authenticated;
grant update (path, sort_order, title, meta_description, draft_data, draft_version) on table public.pages to authenticated;
grant delete on table public.pages to authenticated;

create policy "Owners read their pages" on public.pages
  for select to authenticated using (public.owns_site(site_id));
create policy "Owners add pages" on public.pages
  for insert to authenticated with check (public.owns_site(site_id));
create policy "Owners edit their pages" on public.pages
  for update to authenticated
  using (public.owns_site(site_id))
  with check (public.owns_site(site_id));
create policy "Owners delete pages except home" on public.pages
  for delete to authenticated using (public.owns_site(site_id) and path <> '/');

-- The home page keeps the path "/".
create or replace function public.keep_home_path()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.path = '/' and new.path <> '/' then
    raise exception 'The home page path cannot change' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger pages_keep_home_path
  before update of path on public.pages
  for each row execute function public.keep_home_path();

-- subscriptions: read own only.
grant select on table public.subscriptions to authenticated;
create policy "Users read their subscription" on public.subscriptions
  for select to authenticated using (user_id = (select auth.uid()));

-- form_submissions: read own, mark read/unread, delete.
grant select, delete on table public.form_submissions to authenticated;
grant update (read_at) on table public.form_submissions to authenticated;
create policy "Owners read submissions" on public.form_submissions
  for select to authenticated using (public.owns_site(site_id));
create policy "Owners mark submissions" on public.form_submissions
  for update to authenticated
  using (public.owns_site(site_id))
  with check (public.owns_site(site_id));
create policy "Owners delete submissions" on public.form_submissions
  for delete to authenticated using (public.owns_site(site_id));

-- stripe_events, abuse_reports: no user access at all.

-- ---------------------------------------------------------------------------
-- create_site: called by server code only. Enforces the plan's site limit
-- atomically (the limit itself lives in lib/plans.ts and is passed in).
create or replace function public.create_site(
  p_owner uuid,
  p_name text,
  p_subdomain text,
  p_max_sites integer,
  p_theme jsonb,
  p_pages jsonb
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_site_id uuid;
  v_count integer;
begin
  -- Serialize creates per owner so two tabs can't both slip under the limit.
  perform pg_advisory_xact_lock(hashtextextended(p_owner::text, 0));

  select count(*) into v_count from public.sites where owner_id = p_owner;
  if v_count >= p_max_sites then
    raise exception 'site_limit_reached' using errcode = 'P0001';
  end if;

  insert into public.sites (owner_id, name, subdomain, draft_theme)
  values (p_owner, p_name, p_subdomain, coalesce(p_theme, '{}'::jsonb))
  returning id into v_site_id;

  insert into public.pages (site_id, path, sort_order, title, meta_description, draft_data)
  select v_site_id,
         p->>'path',
         (ordinality - 1)::integer,
         coalesce(p->>'title', ''),
         coalesce(p->>'meta_description', ''),
         coalesce(p->'draft_data', '{}'::jsonb)
  from jsonb_array_elements(coalesce(p_pages, '[]'::jsonb)) with ordinality as t(p, ordinality);

  return v_site_id;
end;
$$;

revoke execute on function public.create_site(uuid, text, text, integer, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_site(uuid, text, text, integer, jsonb, jsonb) to service_role;
