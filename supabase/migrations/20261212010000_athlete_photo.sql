-- Athlete photo shown on Profile and Home.
-- Stored in its own private bucket at <athlete_id>/<uuid>.jpg; the app shows it
-- through short-lived signed URLs. The whole team can see it; only the admin
-- (parent) can change it.

alter table public.athletes add column photo_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('athlete-photos', 'athlete-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy athlete_photos_select on storage.objects for select to authenticated
  using (
    bucket_id = 'athlete-photos'
    and public.has_role(((storage.foldername(name))[1])::uuid, array['admin', 'athlete', 'pt', 'coach']::public.app_role[])
  );
create policy athlete_photos_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'athlete-photos'
    and public.has_role(((storage.foldername(name))[1])::uuid, array['admin']::public.app_role[])
  );
create policy athlete_photos_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'athlete-photos'
    and public.has_role(((storage.foldername(name))[1])::uuid, array['admin']::public.app_role[])
  );
