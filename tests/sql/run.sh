#!/usr/bin/env bash
# Runs the SQL migrations + RLS tests on a throw-away LOCAL Postgres database.
# Needs: a running local PostgreSQL 14+ and the `psql` command.
# Usage:  PGHOST=localhost PGPORT=5432 PGUSER=postgres ./tests/sql/run.sh
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$DIR/../.."
DB="wardrobe_sql_test"
psql -v ON_ERROR_STOP=1 -d postgres -qc "drop database if exists $DB" -c "create database $DB"
trap 'psql -d postgres -qc "drop database if exists $DB" >/dev/null' EXIT
P="psql -v ON_ERROR_STOP=1 -d $DB -q"
$P -f "$DIR/supabase_stub.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do echo "applying $(basename "$f")"; $P -f "$f"; done
echo "re-applying migrations to prove they can be re-run safely"
for f in "$ROOT"/supabase/migrations/*.sql; do $P -f "$f"; done
OUT="$($P -f "$DIR/rls.test.sql" 2>&1 || true)"
echo "$OUT" | sed -E 's/^.*NOTICE:  //' | grep -E "PASS|FAIL|ERROR|ALL SQL" || true
echo "$OUT" | grep -q "ALL SQL TESTS PASSED" || { echo "SQL TESTS FAILED"; exit 1; }
