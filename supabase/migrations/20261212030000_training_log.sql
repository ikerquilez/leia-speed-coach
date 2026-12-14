-- Training log and daily check-in.
-- Session types now line up with clip categories, plus team practice and other,
-- so workload can be summed by the same kinds of work the clips show.

alter table public.sessions drop constraint sessions_kind_check;
update public.sessions set kind = case kind
  when 'speed' then 'drill'
  when 'pt' then 'physical_therapy'
  when 'gym' then 'personal_training'
  else kind end;
alter table public.sessions add constraint sessions_kind_check
  check (kind in ('physical_therapy', 'corrective', 'drill', 'personal_training', 'practice', 'game', 'other'));

-- Workload needs both numbers, so a logged session always has them.
update public.sessions set minutes = coalesce(minutes, 0), rpe = coalesce(rpe, 1);
alter table public.sessions
  alter column minutes set not null,
  alter column rpe set not null;

-- Editing a session keeps it on an athlete the editor works with.
drop policy sessions_modify on public.sessions;
create policy sessions_modify on public.sessions for update to authenticated
  using (created_by = auth.uid() or public.has_role(athlete_id, array['admin']::public.app_role[]))
  with check (public.has_role(athlete_id, array['admin', 'athlete', 'pt']::public.app_role[]));

-- Check-ins: same rule on update.
drop policy checkins_update on public.checkins;
create policy checkins_update on public.checkins for update to authenticated
  using (public.has_role(athlete_id, array['admin', 'athlete']::public.app_role[]))
  with check (public.has_role(athlete_id, array['admin', 'athlete']::public.app_role[]));
