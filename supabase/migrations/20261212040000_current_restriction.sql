-- The current restriction is the one on the PT's latest note. Each new note
-- carries the restriction forward (the form prefills it), so leaving it blank
-- on a new note clears it. The coach sees it only while that latest note is
-- marked to share.
create or replace function public.coach_restriction(p_athlete uuid)
returns text
language sql stable security definer set search_path = public
as $$
  select case when n.share_restrictions_with_coach then nullif(btrim(n.restrictions), '') end
  from public.pt_notes n
  where n.athlete_id = p_athlete
    and public.has_role(p_athlete, array['admin', 'athlete', 'pt', 'coach']::public.app_role[])
  order by n.date desc, n.created_at desc
  limit 1;
$$;

revoke execute on function public.coach_restriction(uuid) from public, anon;
grant execute on function public.coach_restriction(uuid) to authenticated;

-- PT notes: only an admin or PT may write them, and an edit stays on that athlete.
drop policy ptnotes_update on public.pt_notes;
create policy ptnotes_update on public.pt_notes for update to authenticated
  using (created_by = auth.uid() or public.has_role(athlete_id, array['admin']::public.app_role[]))
  with check (public.has_role(athlete_id, array['admin', 'pt']::public.app_role[]));

drop policy tests_modify on public.speed_tests;
create policy tests_modify on public.speed_tests for update to authenticated
  using (created_by = auth.uid() or public.has_role(athlete_id, array['admin']::public.app_role[]))
  with check (public.has_role(athlete_id, array['admin', 'athlete', 'pt']::public.app_role[]));
