-- Plain-language explanation of each written PT note, for parents and trainers
-- who don't read clinical shorthand. Written by the Claude API on the server
-- and stored on the note, so it has the same visibility as the note (admin, PT).

alter table public.pt_notes
  add column plain_summary      text,
  add column plain_status       text check (plain_status in ('pending', 'done', 'failed', 'skipped')),
  add column plain_error        text,
  add column plain_updated_at   timestamptz;
