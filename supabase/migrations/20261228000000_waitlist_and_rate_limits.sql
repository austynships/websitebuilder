-- Landing page waitlist, and the Postgres rate limiter from PRD 8.12.
-- No direct access for anon or authenticated users: server code only.

create table public.waitlist_signups (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- Stored lowercased and trimmed by the server.
  email text not null unique
    check (email = lower(email))
    check (char_length(email) between 3 and 254),
  -- Where the signup came from, e.g. "landing-hero".
  source text check (char_length(source) <= 100)
);

alter table public.waitlist_signups enable row level security;
revoke all on table public.waitlist_signups from anon, authenticated;

-- Fixed-window counters. Keys are opaque strings such as "waitlist:ip:<hash>".
create table public.rate_limits (
  key text not null check (char_length(key) <= 200),
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

alter table public.rate_limits enable row level security;
revoke all on table public.rate_limits from anon, authenticated;

-- Counts one hit for `p_key` in the current window and returns true while the
-- count is within `p_limit`. Atomic, so concurrent requests can't slip past.
create or replace function public.check_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_count integer;
begin
  insert into public.rate_limits as r (key, window_start, count)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set count = r.count + 1
  returning r.count into v_count;

  -- Occasional cleanup of old windows, so the table stays small without a cron job.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_count <= p_limit;
end;
$$;

revoke execute on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;
