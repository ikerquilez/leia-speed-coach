-- Athlete profile: background, dated findings (initial issues, assessments)
-- and attached files (PT evaluations, imaging reports, photos).
-- Findings and files are clinical by default: admin, athlete and PT see them;
-- the coach sees one only when an admin or the PT shares it.

alter table public.athletes
  add column bio text,           -- short background the whole team sees
  add column birth_year int check (birth_year between 1990 and 2030);

create table public.findings (
  id                uuid primary key default gen_random_uuid(),
  athlete_id        uuid not null references public.athletes(id) on delete cascade,
  date              date not null default current_date,
  title             text not null check (length(title) between 1 and 200),
  source            text not null default 'other'
                    check (source in ('pt_evaluation', 'medical', 'coach_assessment', 'parent', 'other')),
  status            text not null default 'active' check (status in ('active', 'improving', 'resolved')),
  body              text,
  shared_with_coach boolean not null default false,
  created_by        uuid default auth.uid() references auth.users(id) on delete set null,
  created_at        timestamptz not null default now()
);

create table public.attachments (
  id                uuid primary key default gen_random_uuid(),
  athlete_id        uuid not null references public.athletes(id) on delete cascade,
  finding_id        uuid references public.findings(id) on delete set null,
  storage_path      text not null unique,  -- '<athlete_id>/<uuid>.<ext>' in the private 'documents' bucket
  file_name         text not null,
  content_type      text,
  size_bytes        bigint,
  shared_with_coach boolean not null default false,
  created_by        uuid default auth.uid() references auth.users(id) on delete set null,
  created_at        timestamptz not null default now()
);

create index on public.findings (athlete_id, date desc);
create index on public.attachments (athlete_id, created_at desc);
create index on public.attachments (finding_id);

create function public.can_view_attachment(p_attachment uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.attachments a
    where a.id = p_attachment
      and (
        public.has_role(a.athlete_id, array['admin', 'athlete', 'pt']::public.app_role[])
        or (a.shared_with_coach and public.has_role(a.athlete_id, array['coach']::public.app_role[]))
      )
  );
$$;

alter table public.findings    enable row level security;
alter table public.attachments enable row level security;

-- findings: admin, athlete, PT read; coach reads shared ones. Admin and PT write.
create policy findings_select on public.findings for select to authenticated
  using (
    public.has_role(athlete_id, array['admin', 'athlete', 'pt']::public.app_role[])
    or (shared_with_coach and public.has_role(athlete_id, array['coach']::public.app_role[]))
  );
create policy findings_insert on public.findings for insert to authenticated
  with check (public.has_role(athlete_id, array['admin', 'pt']::public.app_role[]));
create policy findings_update on public.findings for update to authenticated
  using (public.has_role(athlete_id, array['admin', 'pt']::public.app_role[]))
  with check (public.has_role(athlete_id, array['admin', 'pt']::public.app_role[]));
create policy findings_delete on public.findings for delete to authenticated
  using (
    public.has_role(athlete_id, array['admin']::public.app_role[])
    or (created_by = auth.uid() and public.has_role(athlete_id, array['pt']::public.app_role[]))
  );

-- attachments: same visibility; admin and PT upload; admin deletes
create policy attachments_select on public.attachments for select to authenticated
  using (public.can_view_attachment(id));
create policy attachments_insert on public.attachments for insert to authenticated
  with check (public.has_role(athlete_id, array['admin', 'pt']::public.app_role[]));
create policy attachments_update on public.attachments for update to authenticated
  using (public.has_role(athlete_id, array['admin', 'pt']::public.app_role[]))
  with check (public.has_role(athlete_id, array['admin', 'pt']::public.app_role[]));
create policy attachments_delete on public.attachments for delete to authenticated
  using (
    public.has_role(athlete_id, array['admin']::public.app_role[])
    or (created_by = auth.uid() and public.has_role(athlete_id, array['pt']::public.app_role[]))
  );

-- Private bucket for documents and photos, up to 100 MB each.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 104857600, array[
  'application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/webp',
  'text/plain', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'video/mp4', 'video/quicktime'
])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy documents_storage_select on storage.objects for select to authenticated
  using (
    bucket_id = 'documents'
    and exists (select 1 from public.attachments a where a.storage_path = name and public.can_view_attachment(a.id))
  );
create policy documents_storage_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'documents'
    and public.has_role(((storage.foldername(name))[1])::uuid, array['admin', 'pt']::public.app_role[])
  );
create policy documents_storage_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'documents'
    and exists (
      select 1 from public.attachments a
      where a.storage_path = name
        and (
          public.has_role(a.athlete_id, array['admin']::public.app_role[])
          or (a.created_by = auth.uid() and public.has_role(a.athlete_id, array['pt']::public.app_role[]))
        )
    )
  );
