# ADR 0002: Projects, environments and AI tool access

- **Status:** Accepted for structure and access. **Proposed** for every item that costs money; each needs the founder's approval.
- **Date:** 2026-12-02

## Context

What a read-only check of the Supabase account found on 2026-12-02:

| Project | Ref | Region | Status |
|---|---|---|---|
| pluggedin | `udqweigyevrrffadgrhw` | us-east-1 | Active |
| Plugdin | `vlcswixpkeuqcnhmemsx` | us-west-2 | Paused |
| **Bully Alpha** | `xjgzmxgbbwcwadzrnwff` | us-east-1 | **Paused** |

- All three projects are in **one organization on the Pro plan**.
- Bully and PlugdIN are already separate projects, but they share billing.
- Pro includes $10 a month of compute credit, which covers **one** Micro instance. The active PlugdIN project already uses it.
- Each additional active Micro project costs about **$10 a month** ($0.01344 an hour, according to Supabase's pricing page in December 2026). Paused projects cost nothing for compute.
- The Supabase MCP connector in Claude sessions is **account-wide and can write**. It can see PlugdIN, and it has tools to apply migrations, run SQL, deploy functions, and pause or restore projects.

## Decision

### Projects

1. **Bully never shares a project with PlugdIN.** No Bully tables, functions or secrets ever go into a PlugdIN project, and no tool session for Bully acts on PlugdIN.
2. **Organization (Proposed):** keep Bully in the existing Pro organization to reuse the plan. Moving Bully to its own organization would give it its own billing and team, but a second Pro plan costs another $25 a month. Revisit if Bully gets its own team or investors.

### Environments

| Environment | Where | Cost | Use |
|---|---|---|---|
| **Local** | Supabase CLI stack in Docker (`supabase start`) | Free | Daily development, migration testing, `supabase db reset` |
| **Staging** | Bully Alpha (`xjgzmxgbbwcwadzrnwff`), restored | About $10/month while active | Device builds, RevenueCat sandbox, webhook tests |
| **Production** | New project `bully-prod`, created at launch | About $10/month | Store builds only |

- Staging can stay paused between test cycles, so it costs nothing while paused.
- Production should **not** be created before there's a release candidate.
- Each environment gets its own:
  - Supabase URL and keys
  - RevenueCat project or app keys
  - webhook secrets
  - OAuth client ids and redirect URLs
  - SMTP sender
- The mobile app picks its environment at build time. Plan:
  - an `APP_ENV` value read in `app.config.ts`
  - EAS build profiles `development`, `preview` and `production`
  - a separate bundle id or package for dev builds (for example `…bully.dev`), so test and store builds can be installed side by side
- Production values live in EAS environment variables, never in the repo.
- Migrations move through every environment in order: **local, then staging, then production**, using `supabase db push` against a linked project. **Pushing to a hosted project needs the founder's approval each time.**

### AI tool access to Supabase

- During discovery and day-to-day coding, Claude uses a **project-scoped, read-only** Supabase MCP server: `.mcp.json` at the repo root, pinned to Bully staging with `read_only=true`.
- The account-wide connector should be **disabled for Bully sessions**. That's a setting the founder controls in the app's connector settings; Claude won't change it.
- Write access, if ever needed, is granted for one task and then revoked.
- **Claude never does any of these without the founder's explicit approval in that conversation:**
  - restore, pause or create a project
  - apply or push migrations
  - run write SQL
  - deploy functions
  - set secrets
  - change Auth or dashboard settings
  - touch any PlugdIN project
  - print credentials

## Consequences

- Extra recurring cost is $0 for now, about $10 a month while staging is active, and about $20 a month after launch with staging and production both running.
- Local development needs Docker Desktop and the Supabase CLI. `supabase init` adds `supabase/config.toml`. The local Auth providers and anonymous sign-ins are configured there and version-controlled.
- The project-scoped MCP server needs a one-time sign-in through `/mcp` in a Claude Code terminal session.
