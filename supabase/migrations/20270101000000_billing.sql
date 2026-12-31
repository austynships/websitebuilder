-- Milestone 6: billing.
-- Stripe webhooks are the only writer of subscriptions (service role). This adds
-- when a subscription is set to cancel, one definition of "has Pro access", and
-- a rule that custom domains can only be attached to a Pro owner's site, so no
-- code path (or bug) can connect a domain for a Free account.

alter table public.subscriptions add column cancel_at timestamptz;

-- Pro features stay on while Stripe retries a failed payment (past_due).
-- Keep in step with PRO_ACCESS_STATUSES in lib/plans.ts.
create or replace function public.has_pro_access(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = p_user
      and s.plan = 'pro'
      and s.status in ('active', 'trialing', 'past_due')
  );
$$;

revoke execute on function public.has_pro_access(uuid) from public, anon, authenticated;
grant execute on function public.has_pro_access(uuid) to service_role;

create or replace function public.domains_require_pro()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  select owner_id into v_owner from public.sites where id = new.site_id;
  if v_owner is null or not public.has_pro_access(v_owner) then
    raise exception 'Custom domains are included with Pro.' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.domains_require_pro() from public, anon, authenticated;

create trigger domains_require_pro
  before insert on public.domains
  for each row execute function public.domains_require_pro();

-- The daily job looks for domains whose grace period is over.
create index domains_disable_after_idx on public.domains (disable_after) where disable_after is not null;
