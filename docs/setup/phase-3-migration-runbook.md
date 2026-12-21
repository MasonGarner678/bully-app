# Phase 3 migration runbook: preflight, backup, recovery

For pushing the Phase 2 and 3 migrations to a **hosted** project. Every hosted step here needs the founder's explicit approval first (ADR 0002). Nothing in this file has been run against a hosted project.

Everything marked **Rehearsed** was run on the local stack on 2026-12-21 with synthetic data.

## 1. What cannot be undone by another migration

| Migration | Change | Recorded in `security_remediation_log`? | How to get it back |
|---|---|---|---|
| `20261206140000` | Deactivates Plus grants whose source isn't RevenueCat | **No** | Backup |
| `20261206160000` | Clears names equal to the email prefix | **No** | Backup, or the user sets a name again |
| `20261207120000` | Clears references to another user's category | **No** | Backup (not recommended: the reference was the bug) |
| `20261207130000` | Deletes password users who never confirmed and never signed in | Yes (user id, dates) | Usually nothing to do, see §5.2 |
| `20261207130000` | Clears all other passwords and ends those users' sessions | Yes (user id) | Not restored on purpose; users sign in with an email code |
| `20261207130000` | Deactivates all remaining Plus grants | Yes (user id, source, expiry) | §5.3 |

`20261207120000` also drops the 3-argument `sync_finance_state`. App builds from before this change can no longer sync finance. They keep their local data.

## 2. Preflight

1. Confirm the target is the intended Bully project (`supabase projects list`; compare the project ref). Never a PlugdIN project.
2. Compare `supabase migration list` with `supabase/migrations/`. If the project already has a later migration than `20261202115900`, the push needs `--include-all`.
3. Confirm the RevenueCat webhook is **not** deployed.
4. Decide D2: was hosted email confirmation ever off?
5. Run `supabase/runbooks/phase3_preflight.sql` in the SQL editor. It is read-only and prints counts, no personal data. **Rehearsed:** every count matched what the migrations then changed.

**Do not push if:**
- any row marked `STOP if > 0` is above 0;
- `source = revenuecat` is above 0 and the webhook has ever been live;
- `REVIEW (D2)` is above 0 and D2 is undecided. Those accounts may have been registered with someone else's email. Clearing the password stops the attacker, but any data they put there stays;
- a `DELETED` or `REVOKED` count is higher than you can explain.

Save the output with the date; §4 compares against it.

## 3. Backup (required)

Take it right before the push, with app traffic stopped, so nothing written in between is lost.

- The Free plan has no automatic backups ([Supabase docs](https://supabase.com/docs/guides/platform/backups)), so take a dump yourself. On a paid plan, take the dump as well as relying on the daily backup.
- The files contain emails and finance data. Keep them **outside the repo**, encrypted, and delete them when the recovery window closes.

```
supabase db dump --db-url "<connection string>" -f roles.sql --role-only
supabase db dump --db-url "<connection string>" -f schema.sql
supabase db dump --db-url "<connection string>" -f data.sql --use-copy --data-only -x storage.buckets_vectors -x storage.vector_indexes
```

The two `-x` flags matter. **Rehearsed:** without them the restore fails with `permission denied for table buckets_vectors`.

**A backup counts only once it has been restored.** Before pushing, restore it into Bully's local stack (§5.4) and check the user count. This puts real user data on that computer, so get approval for it, and run `supabase db reset` afterwards.

## 4. Push and verify

1. `supabase db push --dry-run`, then `supabase db push`.
2. Run the preflight script again. Every row except the three `context` rows must be 0. (**Rehearsed**)
3. Compare the log with the saved preflight counts:
   ```sql
   select action, count(*) from public.security_remediation_log group by action order by action;
   ```
   `plus_entitlement_revoked` can be lower than the preflight count, because grants revoked by `20261206140000` are not logged.
4. Enable the *Before User Created* hook, then follow `phase-3-accounts.md` §6–7.

## 5. Recovery

### 5.1 The push fails partway

Each migration file is applied and recorded on its own. The failing file leaves nothing behind (**Rehearsed**), but the files before it **stay applied**. Fix the cause and push again. Don't restore the backup only because a later file failed.

### 5.2 A deleted user complains

Deleted users never signed in, so the preflight's `STOP` rows confirm they had no data. Their email is free again: they start in the app and save the account with that email. Don't re-create the old row, since it may have been registered by someone else.

### 5.3 A genuine Plus grant was revoked

Prefer resyncing the customer from RevenueCat. For a manual grant, check the claim first, then:

```sql
update public.entitlements set active = true, updated_at = now()
where entitlement_key = 'plus' and user_id = '<user id>';
```

**Rehearsed:** the grant stays active, and the one-shot revocation does not run again.

### 5.4 Full restore (last resort)

It loses everything written after the backup, brings back the old passwords and forged Plus grants, and reopens the holes these migrations close. Keep the app offline until the fixed migrations are applied again.

- **Paid plan:** Dashboard → Database → Backups → Restore. The project is unavailable while it runs.
- **From the dump:** restore into an *empty* database that is at the old schema version, in one transaction with triggers off:
  ```
  psql --single-transaction -v ON_ERROR_STOP=1 -c "set session_replication_role = replica" -f data.sql "<connection string>"
  ```
  A new hosted project for this costs money or uses a free slot: ask first.

**Rehearsed** locally: `supabase db reset --local --version 20260417`, then the restore. User, profile, entitlement, transaction, subscription, group membership and session rows had the same checksum as before the backup, and all ten migrations applied again. A restore on a hosted project has not been rehearsed.

### 5.5 Rolling back the code

- **Before any hosted push:** revert the PR. Nothing else to undo.
- **After a push:** go forward, not back. Never edit or delete an applied migration; write a new one. An older app build works offline but can't sync finance.
