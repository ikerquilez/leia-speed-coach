# Leia Speed Coach

Private web app for one athlete's speed training, PT and clip review. Iker (parent) is admin; Leia's PT and coach get role-limited access. Plan: see the project's v1 plan doc.

## Roles

| Role | Sees | Does |
| --- | --- | --- |
| admin | Everything | Invites people, shares clips with the coach, deletes anything |
| athlete | Her clips, tests, check-ins | Daily check-in, uploads |
| pt | Everything except admin settings | PT notes and restrictions, clip comments |
| coach | Only clips shared with them, speed tests, one PT-shared restriction line | Timestamped clip comments |

Access is enforced in Postgres with row-level security (`supabase/migrations`), not just in the UI.

## Stack

Next.js 16 (App Router) · Supabase (Auth magic links, Postgres + RLS, private Storage) · Vercel.

## Setup

1. Create a Supabase project. In **Authentication > Sign In / Providers**, turn off "Allow new users to sign up" (invite only).
2. In **Authentication > URL Configuration**, set Site URL to your app URL and add `<app-url>/auth/callback` to redirect URLs.
3. Run `supabase/migrations/20261211000000_init.sql` in the SQL editor (or `supabase db push` with the CLI).
4. In **Authentication > Users**, add yourself. Edit the email in `supabase/bootstrap.sql` and run it. This creates Leia's profile and an admin invite for you.
5. Copy `.env.example` to `.env.local` and fill in the values from **Project settings > API Keys**.
6. `npm install && npm run dev`, sign in with your email, then invite the PT and coach from **Team**.

On Vercel, import the repo and set the same environment variables. `SUPABASE_SECRET_KEY` is server-only.

## Tests

`scripts/test-rls.sh` runs the migration in a throwaway Postgres database with small auth/storage stand-ins and checks what each role can see (needs `psql`, `createdb` and a running Postgres).

## Filming

On iPhone set Camera > Formats to "Most Compatible" so clips play in every browser. Film 1080p at 60 or 120 fps, from the same angle and distance each time.
