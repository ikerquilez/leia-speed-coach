#!/usr/bin/env bash
# Runs the migration and role-access checks in a throwaway Postgres database.
# Needs psql and a reachable Postgres (PGHOST/PGPORT/PGUSER as usual).
set -euo pipefail
cd "$(dirname "$0")/.."
DB="leia_rls_test_$$"
createdb "$DB"
trap 'dropdb "$DB"' EXIT
psql -d "$DB" -q -v ON_ERROR_STOP=1 -f supabase/tests/stubs.sql $(printf -- '-f %s ' supabase/migrations/*.sql)
psql -d "$DB" -q -v ON_ERROR_STOP=1 -c "grant select,insert,update,delete on all tables in schema public, storage to authenticated;"
psql -d "$DB" -q -v ON_ERROR_STOP=1 -f supabase/tests/rls_test.sql 2>&1 | grep -E "ok:|FAILED|PASSED|ERROR"
