# ADR 0006: Publishable and secret API keys, and the exposed Alpha key

- **Status:** Proposed. Waiting on the founder. No key has been created, rotated or revoked.
- **Date:** 2026-12-21
- **Refines:** ADR 0002 (environments and access)

## The exposure

- `mobile/.env` was committed in `4e4c676` (2026-05-18) and removed in `04cbb2a` (2026-12-02). It is still in the history of `main`, and the repository is public.
- It held four `EXPO_PUBLIC_*` values: the Bully Alpha URL, its API key, a short test-mode Stripe publishable key (probably a stub), and a placeholder project id.
- **The API key is a new-style `sb_publishable_` key.** Earlier reports called it an "anon key" of unknown type; its prefix settles that.
- No secret key, service-role key, JWT or private key was found anywhere in history.

**Risk: low.** Supabase classes publishable keys as safe to ship in an app. Anyone holding one can call the public API, so protection comes from RLS, the Auth hook and rate limits, not from hiding the key. Bully Alpha is also paused. Two cautions:
- Alpha still runs the **old** schema, where clients could grant themselves Plus. Restoring it reopens that until the pending migrations are applied.
- Ignore rules do not undo an exposure. Only revoking the key does.

## Evaluation of the new keys

Source: Supabase docs, checked 2026-12-21 ([migration guide](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys), [signing keys](https://supabase.com/docs/guides/auth/signing-keys)).

**Deadline:** the guide says the legacy `anon` and `service_role` keys work "until the end of 2026". Nothing of Bully's is deployed, so nothing breaks, but no hosted environment should be built on legacy keys now.

| | Legacy `anon` / `service_role` | Publishable / secret |
|---|---|---|
| Rotate one key | No: tied to the JWT secret | Yes, each on its own |
| Effect of rotation on users | Can sign everyone out | None |
| Separate key per backend service | No | Yes |

| Part of Bully | Today | Work needed |
|---|---|---|
| Mobile client | Takes any key through `EXPO_PUBLIC_SUPABASE_ANON_KEY`; Alpha's was already publishable | None required. Renaming to `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is optional |
| `delete-account` | Reads `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`; `verify_jwt = true` | **Required:** read `SUPABASE_PUBLISHABLE_KEYS` and `SUPABASE_SECRET_KEYS` (JSON, keyed by name). It already checks the user itself with `getUser()`, so `verify_jwt` can be turned off if signing keys need it |
| `revenuecat-webhook` | Reads `SUPABASE_SERVICE_ROLE_KEY`; `verify_jwt = false` | **Required:** read `SUPABASE_SECRET_KEYS`, ideally its own named key |
| Tests | Published local demo JWTs | Move to the local publishable/secret keys along with the functions |
| External edge backend | Not in this repo | Its owner must check how it verifies tokens and which key it uses |

## Recommendation

1. **Adopt publishable and secret keys** for staging and production from the start. Change both functions before they are first deployed, as a small separate PR with tests.
2. During staging preparation, once the founder approves each step:
   1. Restore Alpha only when ready to migrate it straight away (`docs/setup/phase-3-migration-runbook.md`).
   2. Create a new publishable key and one secret key per function.
   3. Put the new publishable key in EAS and local env files, never in git.
   4. Delete the exposed publishable key and check that it is refused.
   5. Deactivate the legacy keys once nothing uses them (Supabase says this step is reversible).
3. **Move to asymmetric JWT signing keys separately**, after step 2. It affects `verify_jwt` and the external backend.
4. **Do not rewrite git history.** Once revoked, the key is useless, and a rewrite would break the open PR stack and every clone.
5. Turn on GitHub secret scanning and push protection. This is a repository setting, so it is the founder's call.

## Consequences

- One leaked key can be revoked without affecting the others or signing users out.
- Until step 2.4, the exposed key must be assumed to work whenever Alpha is running.
