---
name: new-migration
description: Create a new Supabase migration for Bully with the project's RLS conventions. Use for any database schema, policy, function or seed change.
---

# New migration

1. Never edit an existing file in `supabase/migrations/`. Create `supabase/migrations/<UTC YYYYMMDDHHMMSS>_<snake_case_description>.sql`.
2. Make it re-runnable where practical: `create table if not exists`, `drop policy if exists` before `create policy`, `create or replace function`.
3. For each new table:
   - `id uuid primary key default gen_random_uuid()` unless there is a reason otherwise
   - `user_id uuid not null references auth.users(id) on delete cascade` for user data
   - `created_at` / `updated_at timestamptz not null default now()` plus the existing `set_updated_at` trigger
   - `alter table ... enable row level security;` and explicit policies (see `.claude/rules/supabase.md`)
   - an index on `user_id` and on columns used for filtering
4. Tables that grant access or money (entitlements, Plus subscriptions) get select-only client policies.
5. Seed any rows that foreign keys depend on in the same migration.
6. Update the matching client code in `mobile/src/services/data/` and its types.
7. Run the `rls-security-reviewer` agent on the migration before finishing.
8. Do not apply the migration to any remote database. Tell the user it needs to be applied and how (`supabase db push` or the dashboard).
