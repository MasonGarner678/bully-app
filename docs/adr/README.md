# Architecture decision records

Short records of decisions that shape Bully's architecture. Each has a status:
**Accepted** (decided, build to it), **Proposed** (recommended, waiting on the founder), or **Superseded**.

To change a decision, add a new ADR that supersedes the old one; don't rewrite history.

| # | Title | Status |
|---|---|---|
| [0001](0001-supabase-native-backend.md) | Supabase-native backend, service by service | Accepted (per-service items marked) |
| [0002](0002-projects-environments-and-access.md) | Projects, environments and AI tool access | Accepted; spend items Proposed |
| [0003](0003-anonymous-first-auth.md) | Anonymous-first auth with permanent upgrade | Accepted; build in Phase 3 |
| [0004](0004-plus-entitlements-revenuecat.md) | Plus entitlements via RevenueCat and a webhook | Accepted (implemented in Phase 2) |
| [0005](0005-auth-bot-protection-turnstile.md) | Bot protection for Auth: Cloudflare Turnstile evaluation | Proposed (not integrated, by instruction) |
| [0006](0006-supabase-publishable-and-secret-keys.md) | Publishable and secret API keys, and the exposed Alpha key | Proposed (nothing rotated) |

## Founder constraints (apply to every ADR)

Set by the founder on 2026-12-02:

- Prefer Supabase-native infrastructure over new third-party services or recurring costs, but adopt a Supabase service only when Bully needs it.
- Bully and PlugdIN use **separate Supabase projects**. Never modify PlugdIN's projects.
- **Ask the founder first** before any of these:
  - provisioning or restoring paid resources
  - running migrations against a hosted project
  - deploying functions
  - changing dashboard settings
  - exposing credentials
