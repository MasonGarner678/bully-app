# Unresolved release requirements

These items are **not built**, and each one blocks a release stage. They came out of the Phase 3 security review and remediation (2026-12-07); see `docs/verification/`.

Do not treat any of them as done until code, tests and (for hosted steps) the founder's approval exist.

| # | Requirement | Blocks | Owner decision needed |
|---|---|---|---|
| R1 | Apple token revocation on account deletion | App Store submission | Yes (Apple key handling) |
| R2 | RevenueCat customer deletion on account deletion | Production (privacy) | Yes |
| R3 | Group membership security (invite-only joins) | Production; group features in any public build | Yes (invite model) |
| R4 | Group ownership transfer | Production, for owners with members | Yes (product rules) |
| R5 | Independent authorization in the bank-linking backend | Any build that can link a bank | Backend is outside this repo |

## R1. Apple token revocation (Sign in with Apple)

**Requirement.** Apple requires apps that offer account deletion to revoke the user's Apple tokens through Apple's REST API (`/auth/revoke`).

**Today.**
- `supabase/functions/delete-account` deletes the Supabase user.
- For Apple users it only logs `Apple token revocation not implemented yet`. See the header comment in that function.

**Needs.**
- Secrets: `APPLE_TEAM_ID`, `APPLE_KEY_ID`, and the Sign in with Apple private key (`.p8`; never in git, and `*.p8` is git-ignored).
- The client re-authenticates with Apple right before deleting and sends the fresh authorization code. The function exchanges the code for a refresh token and revokes that token.

**Done when.**
- Deleting an Apple-linked account revokes the token.
- A failed revocation is reported to the user rather than silently skipped.
- It is tested against Apple's sandbox.

## R2. RevenueCat customer deletion

**Requirement.** Deleting a Bully account should delete the RevenueCat subscriber (`DELETE /v1/subscribers/{app_user_id}`). Otherwise purchase history stays keyed to the deleted user id.

**Today.** This is a TODO in `delete-account`. The Plus webhook isn't deployed yet (ADR 0004).

**Needs.**
- A RevenueCat secret API key stored as a function secret. Ask first before setting it.
- A decision on whether active subscriptions block deletion or are only reported. Apple and Google own the billing, so deleting in RevenueCat does not cancel billing.

**Done when.**
- Deletion removes the subscriber.
- The user is told to cancel through the store.
- It is tested against a RevenueCat sandbox project.

## R3. Group membership security

**Today.** Anyone who knows a group id can join it (self-join). Security review finding M6:
- A stranger can join any group whose id leaks.
- A stranger can block the owner from deleting their account: joining makes the group "have other members", so `delete-account` returns 409.
- The member check and the delete are separate steps, so a join between them can race the deletion.

**Needs.**
- Revocable, expiring invitations in place of open self-join. Enforce them in RLS and in an invite-accept function.
- An atomic check-and-delete (SQL function) for account deletion.

**Done when.**
- pgTAP tests show that a non-invited user cannot join.
- Expired or revoked invites fail.
- Deletion cannot race a join.

## R4. Group ownership transfer

**Today.**
- Deleting an account that owns a group with other members is refused (409). Otherwise the cascade would delete other members' posts, challenges and entries.
- Solo owners' groups cascade away.

**Needs a product decision.** Choose between automatic transfer (for example, to the longest-standing member) and an explicit transfer step before deletion. Also decide what happens when nobody accepts.

**Done when.**
- An owner can always delete their account without destroying other members' data.
- The behavior is tested, including the solo-owner case.

## R5. Bank linking: independent server-side authorization

**Today.**
- In this repo, bank tables and functions require a permanent account. They check `is_anonymous = false` in RLS, and only the server can write bank-synced rows.
- The Plaid integration lives in the external edge backend (`EXPO_PUBLIC_API_URL`, not in this repo).
- The app's bank-connect UI is not gated on a permanent account.

**Needs.** The external backend must do all of this itself, without trusting anything the client says:
- verify the Supabase JWT (signature, expiry, audience);
- refuse `is_anonymous = true`;
- take the user id only from the token;
- keep Plaid access tokens server-side only.

The app should also hide or disable bank linking for anonymous users, as a UX measure. It is not a security control.

**Done when.**
- The backend's tests (in its own repo) cover anonymous, expired and forged tokens.
- This repo's docs link to them.
