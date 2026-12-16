-- Role-access checks. Runs against a plain Postgres with auth/storage stubs
-- (see scripts/test-rls.sh). Raises an exception on the first failed check.
\set ON_ERROR_STOP 1
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'iker@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'pt@example.com'),
  ('00000000-0000-0000-0000-00000000000c', 'coach@example.com'),
  ('00000000-0000-0000-0000-00000000000d', 'stranger@example.com');

\i supabase/bootstrap.sql
update public.invites set email = 'iker@example.com';

create function pg_temp.as_user(p_id text, p_email text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_id, false);
  perform set_config('request.jwt.claim.email', p_email, false);
end $$;

create function pg_temp.check(p_ok boolean, p_what text) returns void language plpgsql as $$
begin
  if not coalesce(p_ok, false) then raise exception 'FAILED: %', p_what; end if;
  raise notice 'ok: %', p_what;
end $$;

set role authenticated;

-- admin accepts bootstrap invite, invites PT and coach
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a', 'iker@example.com');
select pg_temp.check(public.accept_invites() = 1, 'admin accepts bootstrap invite');
select pg_temp.check((select count(*) from public.athletes) = 1, 'admin sees Leia');
insert into public.invites (athlete_id, email, role) select id, 'pt@example.com', 'pt' from public.athletes;
insert into public.invites (athlete_id, email, role) select id, 'coach@example.com', 'coach' from public.athletes;

insert into public.clips (athlete_id, storage_path, drill, shared_with_coach)
  select id, id || '/shared.mp4', 'A-skip', true from public.athletes;
insert into public.clips (athlete_id, storage_path, drill, shared_with_coach)
  select id, id || '/private.mp4', 'Game', false from public.athletes;
insert into storage.objects (bucket_id, name) select 'clips', storage_path from public.clips;
-- The upload form inserts and reads the new id back in one statement (INSERT ... RETURNING)
insert into public.clips (athlete_id, storage_path, drill)
  select id, id || '/returning.mp4', 'Returning check' from public.athletes returning id;
select pg_temp.check(exists (select 1 from public.clips where drill = 'Returning check'), 'admin inserts a clip and reads it back');
update public.clips set title = 'Renamed by admin', category = 'corrective' where drill = 'Returning check';
select pg_temp.check(exists (select 1 from public.clips where title = 'Renamed by admin' and category = 'corrective'), 'admin renames and recategorizes a clip');
-- bulk upload: a photo with a preview, waiting in "To sort"
insert into public.clips (athlete_id, storage_path, thumb_path, title, media_type, needs_review)
  select id, id || '/photo.jpg', id || '/photo.thumb.jpg', 'Photo', 'photo', true from public.athletes;
insert into storage.objects (bucket_id, name) select 'clips', unnest(array[storage_path, thumb_path]) from public.clips where media_type = 'photo';
select pg_temp.check((select count(*) from storage.objects where name like '%/photo%') = 2, 'admin opens a photo and its preview');
update public.clips set category = 'physical_therapy', needs_review = false where media_type = 'photo' or drill = 'Returning check';
select pg_temp.check((select count(*) from public.clips where category = 'physical_therapy' and not needs_review) = 2, 'admin bulk-tags several items at once');
do $$ begin
  update public.clips set thumb_path = athlete_id || '/private.mp4' where media_type = 'photo';
  raise exception 'FAILED: preview path could be repointed';
exception when insufficient_privilege then raise notice 'ok: a clip''s preview path cannot change';
end $$;
delete from storage.objects where name like '%/photo%';
delete from public.clips where media_type = 'photo';
delete from public.clips where drill = 'Returning check';
insert into public.attachments (athlete_id, storage_path, file_name)
  select id, id || '/returning.pdf', 'x.pdf' from public.athletes returning id;
delete from public.attachments where file_name = 'x.pdf';
insert into public.checkins (athlete_id, back_pain) select id, 2 from public.athletes;
insert into public.pt_notes (athlete_id, note, restrictions, share_restrictions_with_coach)
  select id, 'Private PT detail', 'No max-effort sprints until Jan 15', true from public.athletes;
insert into public.speed_tests (athlete_id, test, seconds) select id, '20m', 3.42 from public.athletes;
insert into public.findings (athlete_id, title, source, body) select id, 'Lower back pain on extension', 'pt_evaluation', 'Private clinical detail' from public.athletes;
insert into public.findings (athlete_id, title, source, shared_with_coach) select id, 'Overstriding at top speed', 'coach_assessment', true from public.athletes;
insert into public.attachments (athlete_id, storage_path, file_name) select id, id || '/eval.pdf', 'PT evaluation.pdf' from public.athletes;
insert into public.attachments (athlete_id, storage_path, file_name, shared_with_coach) select id, id || '/plan.pdf', 'Return to run plan.pdf', true from public.athletes;
insert into storage.objects (bucket_id, name) select 'documents', storage_path from public.attachments;
select pg_temp.check((select count(*) from public.findings) = 2, 'admin sees all findings');
insert into public.sessions (athlete_id, date, kind, minutes, rpe) select id, '2026-12-10', 'practice', 90, 6 from public.athletes;
select pg_temp.check((select sum(minutes * rpe) from public.sessions) = 540, 'admin logs a practice session');
do $$ begin
  insert into public.sessions (athlete_id, kind, minutes, rpe) select id, 'speed', 30, 5 from public.athletes;
  raise exception 'FAILED: old session kind accepted';
exception when check_violation then raise notice 'ok: old session kinds rejected';
end $$;
do $$ begin
  insert into public.sessions (athlete_id, kind, rpe) select id, 'game', 5 from public.athletes;
  raise exception 'FAILED: session without minutes accepted';
exception when not_null_violation then raise notice 'ok: sessions need minutes and effort';
end $$;
insert into public.checkins (athlete_id, date, back_pain) select id, '2026-12-10', 3 from public.athletes
  on conflict (athlete_id, date) do update set back_pain = excluded.back_pain;
insert into public.checkins (athlete_id, date, back_pain, sleep_hours) select id, '2026-12-10', 4, 9.5 from public.athletes
  on conflict (athlete_id, date) do update set back_pain = excluded.back_pain, sleep_hours = excluded.sleep_hours;
select pg_temp.check((select back_pain from public.checkins where date = '2026-12-10') = 4, 'admin re-saves a check-in for the same day');

-- PT
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b', 'pt@example.com');
select pg_temp.check(public.accept_invites() = 1, 'PT accepts invite');
select pg_temp.check((select count(*) from public.clips) = 2, 'PT sees all clips');
select pg_temp.check((select bool_and(title is not null and category = 'drill') from public.clips), 'clips default to a title and the drill category');
select pg_temp.check((select count(*) from public.pt_notes) = 1, 'PT sees PT notes');
select pg_temp.check((select count(*) from public.checkins) = 2, 'PT sees check-ins');
select pg_temp.check((select count(*) from public.invites) = 0, 'PT cannot see invites');
select pg_temp.check((select count(*) from public.findings) = 2, 'PT sees all findings');
insert into public.clips (athlete_id, storage_path, title, category)
  select id, id || '/pt.mp4', 'Hip flexor stretch', 'physical_therapy' from public.athletes;
update public.clips set title = 'Half-kneel hip flexor stretch', category = 'physical_therapy' where storage_path like '%/pt.mp4';
select pg_temp.check(exists (select 1 from public.clips where title = 'Half-kneel hip flexor stretch'), 'PT renames own clip');
update public.clips set title = 'PT renamed it' where storage_path like '%/shared.mp4';
select pg_temp.check(not exists (select 1 from public.clips where title = 'PT renamed it'), 'PT cannot rename the admin''s clip');
do $$ begin
  update public.clips set shared_with_coach = true where storage_path like '%/pt.mp4';
  raise exception 'FAILED: PT shared a clip with the coach';
exception when insufficient_privilege then raise notice 'ok: PT cannot share clips with the coach';
end $$;
do $$ begin
  insert into public.clips (athlete_id, storage_path, title, category)
    select id, id || '/bad.mp4', 'x', 'dance' from public.athletes;
  raise exception 'FAILED: unknown category accepted';
exception when check_violation then raise notice 'ok: unknown category rejected';
end $$;
insert into public.findings (athlete_id, title) select id, 'PT follow-up' from public.athletes;
select pg_temp.check((select count(*) from public.findings) = 3, 'PT adds a finding');
insert into public.speed_tests (athlete_id, date, test, seconds, method) select id, '2026-12-11', '10m', 2.31, 'video' from public.athletes;
select pg_temp.check((select count(*) from public.speed_tests) = 2, 'PT logs a speed test');
insert into public.pt_notes (athlete_id, date, note, restrictions, share_restrictions_with_coach)
  select id, '2099-01-01', 'Cleared', null, false from public.athletes;
select pg_temp.check(public.coach_restriction((select id from public.athletes)) is null, 'a newer note with no restriction clears it');
insert into public.pt_notes (athlete_id, date, note, restrictions, share_restrictions_with_coach)
  select id, '2099-01-02', 'Flare-up', 'No sprinting this week', false from public.athletes;
select pg_temp.check(public.coach_restriction((select id from public.athletes)) is null, 'an unshared restriction stays hidden');
insert into public.pt_notes (athlete_id, date, restrictions, share_restrictions_with_coach)
  select id, '2099-01-03', 'No max-effort sprints until Jan 15', true from public.athletes;
insert into public.sessions (athlete_id, date, kind, minutes, rpe) select id, '2026-12-11', 'physical_therapy', 45, 3 from public.athletes;
select pg_temp.check((select count(*) from public.sessions) = 2, 'PT logs a PT session and sees the log');
update public.sessions set minutes = 1 where kind = 'practice';
select pg_temp.check((select minutes from public.sessions where kind = 'practice') = 90, 'PT cannot edit the admin''s session');
do $$ begin
  insert into public.checkins (athlete_id, date, back_pain) select id, '2026-12-11', 0 from public.athletes;
  raise exception 'FAILED: PT wrote a check-in';
exception when insufficient_privilege then raise notice 'ok: PT cannot write check-ins';
end $$;

-- coach
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c', 'coach@example.com');
select pg_temp.check(public.accept_invites() = 1, 'coach accepts invite');
select pg_temp.check((select count(*) from public.clips) = 1, 'coach sees only the shared clip');
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'clips') = 1, 'coach can open only the shared video file');
select pg_temp.check((select count(*) from public.findings) = 1, 'coach sees only the shared finding');
select pg_temp.check((select count(*) from public.attachments) = 1, 'coach sees only the shared attachment');
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'documents') = 1, 'coach opens only the shared document');
do $$ begin
  insert into public.findings (athlete_id, title) select id, 'coach note' from public.athletes;
  raise exception 'FAILED: coach could add a finding';
exception when insufficient_privilege then raise notice 'ok: coach cannot add findings';
end $$;
select pg_temp.check((select count(*) from public.pt_notes) = 0, 'coach cannot read PT notes');
select pg_temp.check((select count(*) from public.checkins) = 0, 'coach cannot read check-ins');
select pg_temp.check((select count(*) from public.sessions) = 0, 'coach cannot read sessions');
select pg_temp.check((select count(*) from public.training_minutes((select id from public.athletes), '2026-01-01', '2026-12-31')) = 2, 'coach sees session minutes and effort for weekly load');
select pg_temp.check((select count(*) from public.checkin_pain((select id from public.athletes), '2026-01-01', '2026-12-31')) >= 1, 'coach sees back pain scores for the weekly summary');
reset role;
update public.pt_notes set plain_summary = 'Plain words', plain_status = 'done' where note is not null;
set role authenticated;
select pg_temp.check((select count(*) from public.pt_plain_summaries((select id from public.athletes))) >= 1, 'coach sees plain-language PT summaries');
select pg_temp.check((select count(*) from public.pt_notes) = 0, 'coach still cannot read the PT notes themselves');
do $$ begin
  insert into public.sessions (athlete_id, kind, minutes, rpe) select id, 'game', 60, 7 from public.athletes;
  raise exception 'FAILED: coach logged a session';
exception when insufficient_privilege then raise notice 'ok: coach cannot log sessions';
end $$;
do $$ begin
  insert into public.checkins (athlete_id, date, back_pain) select id, '2026-12-12', 0 from public.athletes;
  raise exception 'FAILED: coach wrote a check-in';
exception when insufficient_privilege then raise notice 'ok: coach cannot write check-ins';
end $$;
select pg_temp.check((select count(*) from public.speed_tests) = 2, 'coach sees speed tests');
select pg_temp.check(public.coach_restriction((select id from public.athletes)) = 'No max-effort sprints until Jan 15', 'coach sees shared restriction line');
do $$ begin
  insert into public.pt_notes (athlete_id, note) select id, 'coach note' from public.athletes;
  raise exception 'FAILED: coach wrote a PT note';
exception when insufficient_privilege then raise notice 'ok: coach cannot write PT notes';
end $$;
do $$ begin
  insert into public.speed_tests (athlete_id, test, seconds) select id, '10m', 2.0 from public.athletes;
  raise exception 'FAILED: coach logged a speed test';
exception when insufficient_privilege then raise notice 'ok: coach cannot log speed tests';
end $$;
select pg_temp.check((select count(*) from public.team_directory((select id from public.athletes))) = 3, 'coach sees team names');
insert into public.clip_comments (clip_id, at_seconds, body) select id, 1.5, 'Drive the knee' from public.clips;
select pg_temp.check((select count(*) from public.clip_comments) = 1, 'coach comments on shared clip');
update public.clips set shared_with_coach = true;
reset role;
select pg_temp.check((select count(*) from public.clips where shared_with_coach) = 1, 'coach cannot share clips to himself');
set role authenticated;
select pg_temp.check(not exists (select 1 from public.clips where drill = 'Game'), 'private clip still hidden from coach');

-- stranger signed in with no invite sees nothing
reset role;
select id as leia_id from public.athletes \gset
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d', 'stranger@example.com');
select pg_temp.check(public.accept_invites() = 0, 'stranger has no invite');
select pg_temp.check((select count(*) from public.athletes) = 0, 'stranger sees no athlete');
select pg_temp.check((select count(*) from public.clips) = 0, 'stranger sees no clips');
select pg_temp.check((select count(*) from storage.objects) = 0, 'stranger opens no video or document');
select pg_temp.check((select count(*) from public.findings) = 0, 'stranger sees no findings');
select pg_temp.check(public.coach_restriction(:'leia_id') is null, 'stranger gets no restriction');
select pg_temp.check((select count(*) from public.team_directory(:'leia_id')) = 0, 'stranger sees no team names');
select pg_temp.check((select count(*) from public.training_minutes(:'leia_id', '2026-01-01', '2026-12-31')) = 0, 'stranger sees no training');
select pg_temp.check((select count(*) from public.checkin_pain(:'leia_id', '2026-01-01', '2026-12-31')) = 0, 'stranger sees no back pain');
select pg_temp.check((select count(*) from public.pt_plain_summaries(:'leia_id')) = 0, 'stranger sees no PT summaries');

reset role;
select 'ALL RLS CHECKS PASSED';
