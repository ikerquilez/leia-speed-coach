-- Clip categories and editable titles.
-- category: what kind of work the clip shows. Matches the session types planned
-- for the training log, so a clip can later inherit its session's category.
-- title: the clip's name, editable after upload.

alter table public.clips
  add column title text,
  add column category text not null default 'drill'
    check (category in ('physical_therapy', 'corrective', 'drill', 'personal_training', 'game'));

update public.clips set title = coalesce(nullif(drill, ''), 'Clip') where title is null;
-- The default keeps older app versions (which don't send a title) working.
alter table public.clips
  alter column title set default 'Clip',
  alter column title set not null,
  add constraint clips_title_length check (length(btrim(title)) between 1 and 120);

create index on public.clips (athlete_id, category, recorded_on desc);

-- Who may edit a clip's details: the admin, or whoever uploaded it (athlete, PT).
drop policy clips_update on public.clips;
create policy clips_update on public.clips for update to authenticated
  using (
    public.has_role(athlete_id, array['admin']::public.app_role[])
    or (created_by = auth.uid() and public.has_role(athlete_id, array['athlete', 'pt']::public.app_role[]))
  )
  with check (
    public.has_role(athlete_id, array['admin']::public.app_role[])
    or (created_by = auth.uid() and public.has_role(athlete_id, array['athlete', 'pt']::public.app_role[]))
  );

-- Only the admin decides what the coach sees, and nobody moves a clip to
-- another athlete or file.
create function public.clips_guard_update()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.athlete_id <> old.athlete_id or new.storage_path <> old.storage_path or new.created_by is distinct from old.created_by then
    raise exception 'clip owner, athlete and file cannot change' using errcode = '42501';
  end if;
  if new.shared_with_coach <> old.shared_with_coach
     and not public.has_role(old.athlete_id, array['admin']::public.app_role[]) then
    raise exception 'only the admin can share clips with the coach' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.clips_guard_update() from public, anon;

create trigger clips_guard_update
  before update on public.clips
  for each row execute function public.clips_guard_update();
