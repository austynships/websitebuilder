-- Milestone 3: image storage (PRD 8.8).
-- Public bucket "site-images", paths "{site_id}/{uuid}.webp". The bucket itself
-- enforces the size and type limits, for every upload path.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-images', 'site-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Does the signed-in user own the site named by an object's first folder?
-- Folder names that aren't UUIDs never match (no cast errors).
create or replace function public.owns_site_folder(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select public.owns_site(f[1]::uuid)
      from (select storage.foldername(p_name) as f) x
      where f[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    ),
    false
  );
$$;

revoke execute on function public.owns_site_folder(text) from public, anon;
grant execute on function public.owns_site_folder(text) to authenticated, service_role;

-- Owners may upload, replace and delete only in their own sites' folders.
-- Anyone can view images through the public URL; listing needs ownership.
create policy "Owners read their site images" on storage.objects
  for select to authenticated
  using (bucket_id = 'site-images' and public.owns_site_folder(name));

create policy "Owners upload site images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-images' and public.owns_site_folder(name));

create policy "Owners replace site images" on storage.objects
  for update to authenticated
  using (bucket_id = 'site-images' and public.owns_site_folder(name))
  with check (bucket_id = 'site-images' and public.owns_site_folder(name));

create policy "Owners delete site images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-images' and public.owns_site_folder(name));
