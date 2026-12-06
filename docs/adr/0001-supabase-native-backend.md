# ADR 0001: Supabase-native backend, service by service

- **Status:** Accepted. The table below marks each service as Use now, Use when, or Not now.
- **Date:** 2026-12-02

## Context

The founder already pays for a Supabase Pro organization (for PlugdIN). They want Bully to use Supabase's own infrastructure before adding other vendors or recurring costs. They also don't want services turned on just because they are available.

Today Bully uses:
- Postgres with RLS
- Supabase Auth (anonymous)
- one Edge Function (`revenuecat-webhook`)
- an external "edge backend" at `EXPO_PUBLIC_API_URL` for AI, Plaid and Plus status. Its code is not in this repo, and nobody has said where it runs.

## Decision

Postgres, Auth and Edge Functions are Bully's backend. Each other Supabase service is adopted only when a specific feature needs it:

| Service | Verdict | Why / trigger |
|---|---|---|
| **Postgres + RLS** | **Use now** | The source of truth for synced data. Schema changes only through `supabase/migrations/`. |
| **Auth** | **Use now** | Covers anonymous, email OTP, Apple and Google natively ([ADR 0003](0003-anonymous-first-auth.md)). |
| **Edge Functions** | **Use now** | For webhooks and anything that needs a secret: `revenuecat-webhook` today, then `delete-account`, then AI and Plaid (below). |
| **Vault** (encrypted secrets in Postgres) | **Use when** Plaid ships | Plaid access tokens must be stored server-side, encrypted, and never readable by the client. |
| **Cron** (`pg_cron`, plus `pg_net` to call functions) | **Use when** the first scheduled job exists | First candidates:<br>- clean up abandoned anonymous users (for example, no activity for 30 days and never upgraded)<br>- prune `ai_events`<br>- refresh Plaid transactions<br>Streak evaluation only if streaks become server-authoritative. |
| **Storage** | **Not now** | Nothing is uploaded today. `avatar_uri` is a local file URI. Adopt it for synced avatars or progress photos, with per-user RLS on `storage.objects`. |
| **Realtime** | **Not now** | No live feature needs it. Groups can poll. Reconsider for a live group feed. |
| **Queues** (`pgmq`) | **Not now** | No job volume justifies it; Cron plus Edge Functions are enough. |
| **Vector** (`pgvector`) | **Not now** | The AI roasts don't need retrieval. |
| **Branching** | **Not now** | It costs about $0.013/hour per branch and needs the GitHub integration. The local CLI stack gives isolation for free ([ADR 0002](0002-projects-environments-and-access.md)). |
| **Read replicas, point-in-time recovery, custom domain, larger compute, log drains** | **Not now** | These are scale or compliance features. Revisit them at launch based on real traffic. |

### Non-Supabase services that are still required

These are kept small and justified:

- **RevenueCat:** wraps App Store and Google Play billing ([ADR 0004](0004-plus-entitlements-revenuecat.md)). It's free up to its revenue threshold, and Supabase has no equivalent.
- **Email delivery (custom SMTP)** for email OTP. Supabase's built-in email is for testing only: it is heavily rate-limited and only sends to the organization's team members. Any SMTP provider works, and several have free tiers; pick one when Phase 3 ships.
- **CAPTCHA** for anonymous sign-up and OTP requests. Supabase verifies the token natively but needs an hCaptcha or Cloudflare Turnstile site key. Both have free tiers ([ADR 0003](0003-anonymous-first-auth.md)).
- **Expo push service** for push notifications (free). An Edge Function calls it; Supabase doesn't send push itself.
- **Apple Developer Program** (needed to ship on iOS at all) and a **Google Cloud OAuth client** (free).

### The external edge backend

**Proposed:** move the AI and Plaid endpoints into Supabase Edge Functions in this repo, so all backend code is in one place and versioned. This needs the founder to say where the current backend runs and whether it holds anything (keys, data) that must be migrated. Until then, the app treats those endpoints as optional.

## Consequences

- Each newly adopted service gets its own short ADR, or a row update here, before it is built.
- A single vendor is a risk, but it is accepted. Mitigation: everything in plain Postgres and SQL migrations, and Edge Functions are standard Deno.
- Paid add-ons (larger compute, point-in-time recovery, replicas) always need the founder's approval.
