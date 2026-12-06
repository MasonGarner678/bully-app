# ADR 0004: Plus entitlements via RevenueCat and a webhook

- **Status:** Accepted. Implemented in Phase 2 ([PR #2](https://github.com/MasonGarner678/bully-app/pull/2)).
- **Date:** 2026-12-02

## Context

Plus is a digital subscription sold inside the app, so Apple and Google require it to go through their in-app purchase systems. The client must never be able to decide by itself that a user has Plus.

## Decision

**Purchases**
- RevenueCat (`react-native-purchases@11.1.1`) handles store purchases.
  - Version 12 needs React Native 0.88 or newer, and the app is on 0.81.
  - The RevenueCat app user ID is the Supabase user id.
  - The entitlement id is `plus`.

**Who can grant Plus**
- Only the `revenuecat-webhook` Edge Function writes `entitlements` and `subscriptions` where `scope = 'plus'`.
  - It does not trust the webhook payload. It re-fetches the subscriber from RevenueCat's API using the secret key.
- Clients can read those rows but not write them; RLS enforces this.

**What the app checks**
- The app checks, in order:
  1. RevenueCat
  2. the server row
  3. a cache
- The cache:
  - only counts if it came from RevenueCat or the server
  - is honoured for at most 72 hours
  - is never honoured past the renewal date
- The only local unlock is a stub that works in `__DEV__` builds only.

**Paid features that cost money on the server** (AI) must check `public.entitlements` on the server.

## Consequences

- RevenueCat is a third-party dependency that has no Supabase equivalent. It is free below its revenue threshold.
- Upgrading anonymous accounts keeps the user id, so purchases stay attached to the account ([ADR 0003](0003-anonymous-first-auth.md)).
- Prices, trial length and which features are Plus are product decisions; they are configured in the stores, not in code.
