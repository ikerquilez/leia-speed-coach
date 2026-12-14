-- Names and roles of everyone on an athlete's team, so comments can show who
-- wrote them. Readable by any team member; returns nothing to outsiders.
create function public.team_directory(p_athlete uuid)
returns table (user_id uuid, display_name text, role public.app_role)
language sql stable security definer set search_path = public
as $$
  select m.user_id, m.display_name, m.role
  from public.memberships m
  where m.athlete_id = p_athlete
    and public.has_role(p_athlete, array['admin', 'athlete', 'pt', 'coach']::public.app_role[]);
$$;

revoke all on function public.team_directory(uuid) from public, anon;
grant execute on function public.team_directory(uuid) to authenticated;
