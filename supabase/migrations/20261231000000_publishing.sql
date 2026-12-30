-- Milestone 4: publishing.
--
-- Drafts must never reach the live site before the owner publishes. Content,
-- titles, descriptions and the theme already had published copies. This adds
-- the last two pieces: a page's published address, and deletes that wait for
-- the next publish.

alter table public.pages
  add column published_path text,
  add column deleted_at timestamptz;

comment on column public.pages.published_path is 'The address the live site serves this page at; set only by publish_site.';
comment on column public.pages.deleted_at is 'Deleted in the editor but still live until the next publish.';

-- A page deleted in the editor keeps its row (and live address) until publish,
-- so the draft address it held can be reused right away.
alter table public.pages drop constraint pages_site_id_path_key;
create unique index pages_site_path_live_key on public.pages (site_id, path) where deleted_at is null;
create index pages_site_published_path_idx on public.pages (site_id, published_path) where published_at is not null;

-- Deleting a page from the editor. A page that was never published goes at
-- once; a published one is marked and removed from the live site on publish.
-- The home page can't be deleted.
create or replace function public.delete_page(p_page uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_page record;
begin
  select id, site_id, path, published_at into v_page
  from public.pages
  where id = p_page and deleted_at is null;

  if v_page.id is null or not public.owns_site(v_page.site_id) then
    raise exception 'Page not found' using errcode = 'P0002';
  end if;
  if v_page.path = '/' then
    raise exception 'The home page can''t be deleted' using errcode = '23514';
  end if;

  if v_page.published_at is null then
    delete from public.pages where id = p_page;
  else
    update public.pages set deleted_at = now() where id = p_page;
  end if;
end;
$$;

revoke execute on function public.delete_page(uuid) from public, anon;
grant execute on function public.delete_page(uuid) to authenticated, service_role;

-- Owners now delete through delete_page() only.
drop policy "Owners delete pages except home" on public.pages;
revoke delete on table public.pages from authenticated;

-- Publishes a site in one transaction: the theme and every page's content,
-- title, description and address; pages deleted since the last publish go.
-- p_versions maps page id -> the draft_version the server validated, so
-- nothing changed after validation can slip onto the live site.
-- Called by server code after an ownership check; never by browsers.
create or replace function public.publish_site(p_site uuid, p_versions jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_site record;
  v_expected int;
  v_actual int;
begin
  select id, status into v_site from public.sites where id = p_site for update;
  if v_site.id is null then
    raise exception 'Site not found' using errcode = 'P0002';
  end if;
  if v_site.status <> 'active' then
    raise exception 'This site is suspended' using errcode = '42501';
  end if;

  -- The set of pages and their versions must match what was validated.
  select count(*) into v_expected from jsonb_object_keys(p_versions);
  select count(*) into v_actual
  from public.pages p
  where p.site_id = p_site
    and p.deleted_at is null
    and (p_versions ->> p.id::text)::int = p.draft_version;
  if v_actual <> v_expected
     or v_actual <> (select count(*) from public.pages where site_id = p_site and deleted_at is null) then
    raise exception 'The site changed while publishing' using errcode = '40001';
  end if;

  delete from public.pages where site_id = p_site and deleted_at is not null;

  update public.pages
  set published_title = title,
      published_meta_description = meta_description,
      published_data = draft_data,
      published_path = path,
      published_at = now()
  where site_id = p_site;

  update public.sites
  set published_theme = draft_theme,
      published_at = now(),
      first_published_at = coalesce(first_published_at, now())
  where id = p_site;
end;
$$;

-- Takes the site off the web. Drafts and the last published copy stay.
create or replace function public.unpublish_site(p_site uuid)
returns void
language sql
set search_path = ''
as $$
  update public.sites set published_at = null where id = p_site;
$$;

revoke execute on function public.publish_site(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.unpublish_site(uuid) from public, anon, authenticated;
grant execute on function public.publish_site(uuid, jsonb) to service_role;
grant execute on function public.unpublish_site(uuid) to service_role;
