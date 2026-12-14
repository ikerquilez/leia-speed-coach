-- INSERT ... RETURNING (used by the upload form to get the new clip id) checks
-- the SELECT policy against the new row. can_view_clip(id) / can_view_attachment(id)
-- look the row up by id, but a STABLE function can't see a row inserted by the
-- same statement, so the check failed. Check the row's own columns instead.

drop policy clips_select on public.clips;
create policy clips_select on public.clips for select to authenticated
  using (
    public.has_role(athlete_id, array['admin', 'athlete', 'pt']::public.app_role[])
    or (shared_with_coach and public.has_role(athlete_id, array['coach']::public.app_role[]))
  );

drop policy attachments_select on public.attachments;
create policy attachments_select on public.attachments for select to authenticated
  using (
    public.has_role(athlete_id, array['admin', 'athlete', 'pt']::public.app_role[])
    or (shared_with_coach and public.has_role(athlete_id, array['coach']::public.app_role[]))
  );
