-- Leia speed coaching app: initial schema
-- Every row hangs off an athlete. Access is decided by the caller's role
-- on that athlete (memberships), enforced with row-level security.

create type public.app_role as enum ('admin', 'athlete', 'pt', 'coach');

-- ---------------------------------------------------------------- tables

create table public.athletes (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  sport         text,
  primary_event text,
  goals         text,
  created_at    timestamptz not null default now()
);

create table public.memberships (
  athlete_id   uuid not null references public.athletes(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         public.app_role not null,
  display_name text,
  created_at   timestamptz not null default now(),
  primary key (athlete_id, user_id)
);

create table public.invites (
  id          uuid primary key default gen_random_uuid(),
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  email       text not null check (email = lower(email)),
  role        public.app_role not null,
  display_name text,
  invited_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  accepted_at timestamptz,
  unique (athlete_id, email)
);

create table public.sessions (
  id         uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  date       date not null default current_date,
  kind       text not null check (kind in ('speed', 'pt', 'gym', 'practice', 'game', 'other')),
  minutes    int check (minutes between 0 and 600),
  rpe        int check (rpe between 1 and 10),
  notes      text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.clips (
  id                uuid primary key default gen_random_uuid(),
  athlete_id        uuid not null references public.athletes(id) on delete cascade,
  storage_path      text not null unique,  -- '<athlete_id>/<uuid>.<ext>' in the private 'clips' bucket
  recorded_on       date not null default current_date,
  drill             text,
  camera_angle      text check (camera_angle in ('side', 'front', 'back', 'diagonal', 'game')),
  notes             text,
  shared_with_coach boolean not null default false,
  session_id        uuid references public.sessions(id) on delete set null,
  created_by        uuid default auth.uid() references auth.users(id) on delete set null,
  created_at        timestamptz not null default now()
);

create table public.clip_comments (
  id         uuid primary key default gen_random_uuid(),
  clip_id    uuid not null references public.clips(id) on delete cascade,
  author_id  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  at_seconds numeric(8, 3) check (at_seconds >= 0),  -- null = comment on the whole clip
  body       text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table public.speed_tests (
  id         uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  date       date not null default current_date,
  test       text not null check (test in ('10m', '20m', 'flying10m', '40yd')),
  seconds    numeric(6, 3) not null check (seconds > 0),
  method     text check (method in ('hand', 'video', 'gates')),
  notes      text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.checkins (
  id         uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  date       date not null default current_date,
  back_pain  int not null check (back_pain between 0 and 10),
  soreness   int check (soreness between 0 and 10),
  fatigue    int check (fatigue between 0 and 10),
  sleep_hours numeric(3, 1) check (sleep_hours between 0 and 24),
  note       text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (athlete_id, date)
);

create table public.pt_notes (
  id                        uuid primary key default gen_random_uuid(),
  athlete_id                uuid not null references public.athletes(id) on delete cascade,
  date                      date not null default current_date,
  note                      text,
  restrictions              text,  -- e.g. 'No max-effort sprints until Jan 15'
  share_restrictions_with_coach boolean not null default false,
  created_by                uuid default auth.uid() references auth.users(id) on delete set null,
  created_at                timestamptz not null default now()
);

create index on public.memberships (user_id);
create index on public.sessions (athlete_id, date desc);
create index on public.clips (athlete_id, recorded_on desc);
create index on public.clip_comments (clip_id, at_seconds);
create index on public.speed_tests (athlete_id, test, date);
create index on public.checkins (athlete_id, date desc);
create index on public.pt_notes (athlete_id, date desc);

-- ------------------------------------------------------- helper functions
-- security definer so policies can read memberships without recursing into
-- memberships' own policies.

create function public.has_role(p_athlete uuid, p_roles public.app_role[])
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.memberships
    where athlete_id = p_athlete and user_id = auth.uid() and role = any (p_roles)
  );
$$;

create function public.can_view_clip(p_clip uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.clips c
    where c.id = p_clip
      and (
        public.has_role(c.athlete_id, array['admin', 'athlete', 'pt']::public.app_role[])
        or (c.shared_with_coach and public.has_role(c.athlete_id, array['coach']::public.app_role[]))
      )
  );
$$;

-- Latest restriction line the PT chose to share; the only health detail a coach sees.
create function public.coach_restriction(p_athlete uuid)
returns text
language sql stable security definer set search_path = public
as $$
  select n.restrictions from public.pt_notes n
  where n.athlete_id = p_athlete
    and n.share_restrictions_with_coach
    and n.restrictions is not null
    and public.has_role(p_athlete, array['admin', 'athlete', 'pt', 'coach']::public.app_role[])
  order by n.date desc, n.created_at desc
  limit 1;
$$;

-- Called after sign-in: turns pending invites for the caller's email into memberships.
create function public.accept_invites()
returns int
language plpgsql security definer set search_path = public
as $$
declare
  v_email text := lower(auth.jwt() ->> 'email');
  v_count int;
begin
  if auth.uid() is null or v_email is null then
    return 0;
  end if;

  insert into public.memberships (athlete_id, user_id, role, display_name)
  select i.athlete_id, auth.uid(), i.role, i.display_name
  from public.invites i
  where i.email = v_email and i.accepted_at is null
  on conflict (athlete_id, user_id) do update set role = excluded.role;
  get diagnostics v_count = row_count;

  update public.invites set accepted_at = now()
  where email = v_email and accepted_at is null;

  return v_count;
end;
$$;

revoke all on function public.accept_invites() from public, anon;
grant execute on function public.accept_invites() to authenticated;

-- ------------------------------------------------------------------- RLS

alter table public.athletes      enable row level security;
alter table public.memberships   enable row level security;
alter table public.invites       enable row level security;
alter table public.sessions      enable row level security;
alter table public.clips         enable row level security;
alter table public.clip_comments enable row level security;
alter table public.speed_tests   enable row level security;
alter table public.checkins      enable row level security;
alter table public.pt_notes      enable row level security;

-- athletes: whole team reads, admin edits
create policy athletes_select on public.athletes for select to authenticated
  using (public.has_role(id, array['admin', 'athlete', 'pt', 'coach']::public.app_role[]));
create policy athletes_update on public.athletes for update to authenticated
  using (public.has_role(id, array['admin']::public.app_role[]));

-- memberships: see your own rows; admin sees and manages the team
create policy memberships_select on public.memberships for select to authenticated
  using (user_id = auth.uid() or public.has_role(athlete_id, array['admin']::public.app_role[]));
create policy memberships_admin_write on public.memberships for all to authenticated
  using (public.has_role(athlete_id, array['admin']::public.app_role[]))
  with check (public.has_role(athlete_id, array['admin']::public.app_role[]));

-- invites: admin only
create policy invites_admin on public.invites for all to authenticated
  using (public.has_role(athlete_id, array['admin']::public.app_role[]))
  with check (public.has_role(athlete_id, array['admin']::public.app_role[]));

-- sessions: admin, athlete, PT
create policy sessions_select on public.sessions for select to authenticated
  using (public.has_role(athlete_id, array['admin', 'athlete', 'pt']::public.app_role[]));
create policy sessions_insert on public.sessions for insert to authenticated
  with check (public.has_role(athlete_id, array['admin', 'athlete', 'pt']::public.app_role[]));
create policy sessions_modify on public.sessions for update to authenticated
  using (created_by = auth.uid() or public.has_role(athlete_id, array['admin']::public.app_role[]));
create policy sessions_delete on public.sessions for delete to authenticated
  using (created_by = auth.uid() or public.has_role(athlete_id, array['admin']::public.app_role[]));

-- clips: admin, athlete, PT see all; coach sees shared only; only admin shares or deletes
create policy clips_select on public.clips for select to authenticated
  using (public.can_view_clip(id));
create policy clips_insert on public.clips for insert to authenticated
  with check (
    public.has_role(athlete_id, array['admin', 'athlete', 'pt']::public.app_role[])
    and (not shared_with_coach or public.has_role(athlete_id, array['admin']::public.app_role[]))
  );
create policy clips_update on public.clips for update to authenticated
  using (public.has_role(athlete_id, array['admin']::public.app_role[]));
create policy clips_delete on public.clips for delete to authenticated
  using (public.has_role(athlete_id, array['admin']::public.app_role[]));

-- clip comments: anyone who can see the clip reads and comments; authors edit their own
create policy comments_select on public.clip_comments for select to authenticated
  using (public.can_view_clip(clip_id));
create policy comments_insert on public.clip_comments for insert to authenticated
  with check (author_id = auth.uid() and public.can_view_clip(clip_id));
create policy comments_update on public.clip_comments for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy comments_delete on public.clip_comments for delete to authenticated
  using (
    author_id = auth.uid()
    or exists (select 1 from public.clips c where c.id = clip_id
               and public.has_role(c.athlete_id, array['admin']::public.app_role[]))
  );

-- speed tests: whole team reads; admin, athlete, PT record
create policy tests_select on public.speed_tests for select to authenticated
  using (public.has_role(athlete_id, array['admin', 'athlete', 'pt', 'coach']::public.app_role[]));
create policy tests_insert on public.speed_tests for insert to authenticated
  with check (public.has_role(athlete_id, array['admin', 'athlete', 'pt']::public.app_role[]));
create policy tests_modify on public.speed_tests for update to authenticated
  using (created_by = auth.uid() or public.has_role(athlete_id, array['admin']::public.app_role[]));
create policy tests_delete on public.speed_tests for delete to authenticated
  using (public.has_role(athlete_id, array['admin']::public.app_role[]));

-- check-ins: admin, athlete, PT read; athlete and admin write. Never the coach.
create policy checkins_select on public.checkins for select to authenticated
  using (public.has_role(athlete_id, array['admin', 'athlete', 'pt']::public.app_role[]));
create policy checkins_insert on public.checkins for insert to authenticated
  with check (public.has_role(athlete_id, array['admin', 'athlete']::public.app_role[]));
create policy checkins_update on public.checkins for update to authenticated
  using (public.has_role(athlete_id, array['admin', 'athlete']::public.app_role[]));
create policy checkins_delete on public.checkins for delete to authenticated
  using (public.has_role(athlete_id, array['admin']::public.app_role[]));

-- PT notes: admin and PT only. The coach gets coach_restriction() instead.
create policy ptnotes_select on public.pt_notes for select to authenticated
  using (public.has_role(athlete_id, array['admin', 'pt']::public.app_role[]));
create policy ptnotes_insert on public.pt_notes for insert to authenticated
  with check (public.has_role(athlete_id, array['admin', 'pt']::public.app_role[]));
create policy ptnotes_update on public.pt_notes for update to authenticated
  using (created_by = auth.uid() or public.has_role(athlete_id, array['admin']::public.app_role[]));
create policy ptnotes_delete on public.pt_notes for delete to authenticated
  using (public.has_role(athlete_id, array['admin']::public.app_role[]));

-- --------------------------------------------------------------- storage
-- Private bucket. Object names are '<athlete_id>/<file>'.

-- Phone clips: up to 2 GB each, video types only. The project-wide upload
-- limit (Storage settings) must also be raised to at least this on Pro.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('clips', 'clips', false, 2147483648, array['video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy clips_storage_select on storage.objects for select to authenticated
  using (
    bucket_id = 'clips'
    and exists (select 1 from public.clips c where c.storage_path = name and public.can_view_clip(c.id))
  );
create policy clips_storage_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'clips'
    and public.has_role(((storage.foldername(name))[1])::uuid, array['admin', 'athlete', 'pt']::public.app_role[])
  );
create policy clips_storage_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'clips'
    and public.has_role(((storage.foldername(name))[1])::uuid, array['admin']::public.app_role[])
  );
