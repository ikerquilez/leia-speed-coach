-- Coaches can see weekly training load and the weekly summary, without
-- reading the raw log. These functions return only the numbers those views
-- need: no session notes, no check-in notes, no soreness or tiredness. Of the
-- PT's notes, coaches get only the plain-language explanation (Iker's choice,
-- 2026-12-16), never the note itself. The sessions, checkins and pt_notes
-- tables stay closed to coaches.

create function public.training_minutes(p_athlete uuid, p_from date, p_to date)
returns table (date date, kind text, minutes int, rpe int)
language sql stable security definer set search_path = public
as $$
  select s.date, s.kind, s.minutes, s.rpe
  from public.sessions s
  where s.athlete_id = p_athlete
    and s.date between p_from and p_to
    and public.has_role(p_athlete, array['admin', 'athlete', 'pt', 'coach']::public.app_role[])
  order by s.date;
$$;

create function public.checkin_pain(p_athlete uuid, p_from date, p_to date)
returns table (date date, back_pain int, sleep_hours numeric)
language sql stable security definer set search_path = public
as $$
  select c.date, c.back_pain, c.sleep_hours
  from public.checkins c
  where c.athlete_id = p_athlete
    and c.date between p_from and p_to
    and public.has_role(p_athlete, array['admin', 'athlete', 'pt', 'coach']::public.app_role[])
  order by c.date;
$$;

create function public.pt_plain_summaries(p_athlete uuid)
returns table (date date, plain_summary text)
language sql stable security definer set search_path = public
as $$
  select n.date, n.plain_summary
  from public.pt_notes n
  where n.athlete_id = p_athlete
    and n.plain_status = 'done'
    and nullif(btrim(n.plain_summary), '') is not null
    and public.has_role(p_athlete, array['admin', 'athlete', 'pt', 'coach']::public.app_role[])
  order by n.date desc, n.created_at desc;
$$;

revoke execute on function public.pt_plain_summaries(uuid) from public, anon;
grant execute on function public.pt_plain_summaries(uuid) to authenticated;
revoke execute on function public.training_minutes(uuid, date, date) from public, anon;
revoke execute on function public.checkin_pain(uuid, date, date) from public, anon;
grant execute on function public.training_minutes(uuid, date, date) to authenticated;
grant execute on function public.checkin_pain(uuid, date, date) to authenticated;
