-- One-time setup after the first migration. Run in the Supabase SQL editor.
-- 1. In Authentication > Users, "Add user" with the admin's email (signups stay disabled).
-- 2. Replace the email below, run this, then sign in. The invite becomes an admin membership.

with leia as (
  insert into public.athletes (name, sport, primary_event, goals)
  values ('Leia Quilez', 'Soccer', null, 'Faster acceleration and top speed; protect the lower back')
  returning id
)
insert into public.invites (athlete_id, email, role, display_name)
select id, lower('ADMIN_EMAIL@example.com'), 'admin', 'Iker' from leia;
