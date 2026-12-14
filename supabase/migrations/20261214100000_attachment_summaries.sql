-- Plain-language summaries of PDF attachments, written by the Claude API on the
-- server. They live on the attachment row, so whoever can see the file can read
-- its summary; only admin and PT (who can update attachments) can generate one.

alter table public.attachments
  add column summary            text,
  add column summary_status     text check (summary_status in ('pending', 'done', 'failed', 'skipped')),
  add column summary_error      text,
  add column summary_updated_at timestamptz;
