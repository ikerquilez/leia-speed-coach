-- Bulk upload: photos alongside videos, a "To sort" flag, and small preview images.
-- media_type:   'video' or 'photo'. Photos are mostly PT exercises that aren't filmed.
-- needs_review: set by the bulk uploader; cleared once someone tags the item ("To sort" inbox).
-- thumb_path:   optional small JPEG preview in the same private bucket, made on the phone at upload.

alter table public.clips
  add column media_type text not null default 'video' check (media_type in ('video', 'photo')),
  add column needs_review boolean not null default false,
  add column thumb_path text unique;

create index on public.clips (athlete_id, needs_review) where needs_review;

-- The clips bucket now also takes photos.
update storage.buckets
  set allowed_mime_types = array[
    'video/mp4', 'video/quicktime', 'video/webm',
    'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'
  ]
  where id = 'clips';

-- A preview is readable by exactly the people who can open its clip.
drop policy clips_storage_select on storage.objects;
create policy clips_storage_select on storage.objects for select to authenticated
  using (
    bucket_id = 'clips'
    and exists (
      select 1 from public.clips c
      where (c.storage_path = name or c.thumb_path = name) and public.can_view_clip(c.id)
    )
  );

-- The file, its kind and its preview are fixed at upload.
create or replace function public.clips_guard_update()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.athlete_id <> old.athlete_id or new.storage_path <> old.storage_path or new.created_by is distinct from old.created_by
     or new.media_type <> old.media_type or new.thumb_path is distinct from old.thumb_path then
    raise exception 'clip owner, athlete and file cannot change' using errcode = '42501';
  end if;
  if new.shared_with_coach <> old.shared_with_coach
     and not public.has_role(old.athlete_id, array['admin']::public.app_role[]) then
    raise exception 'only the admin can share clips with the coach' using errcode = '42501';
  end if;
  return new;
end;
$$;
