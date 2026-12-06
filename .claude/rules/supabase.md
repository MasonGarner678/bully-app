---
paths:
  - "supabase/**"
  - "mobile/src/services/**"
---

# Supabase rules

- Schema changes: add a new migration `supabase/migrations/YYYYMMDDHHMMSS_description.sql`. Never edit an existing migration (a hook blocks it).
- Every new table: `alter table ... enable row level security;` plus explicit policies. Default to `auth.uid() = user_id`, with separate `select` / `insert` / `update` / `delete` policies when the rules differ.
- Never `using (true)` on user data.
- Tables that decide money or access (`entitlements`, `subscriptions` where `scope = 'plus'`) are **select-only** for clients. Writes come from the service role (edge function or store webhook).
- Helper functions used inside RLS policies that query an RLS-protected table must be `security definer` with `set search_path = public`, or they recurse.
- Client code: use the shared client from `@/services/supabase/client`. Get the user through `requireAuthenticatedUserId()`; never pass a user id from the client to the backend and trust it.
- Prefer `upsert` over delete-then-insert. Multi-step writes that must be atomic belong in a SQL function (RPC).
- Seed any rows that foreign keys depend on (for example built-in `categories`) in a migration.
- Never put the service-role key in the app or in `mobile/.env`.
- Tables and functions for sensitive financial data (bank linking, bank-synced data) also require a permanent account: `coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false`. Don't rely on the UI for this.
- Test migrations locally (`supabase db reset`) first. Pushing to a hosted project, deploying functions, setting secrets and changing Auth settings need the founder's explicit approval each time. Never act on a PlugdIN project.
- Adopting a new Supabase service (Storage, Realtime, Cron, Vault, Queues…) needs an ADR row in `docs/adr/0001-supabase-native-backend.md` first.
