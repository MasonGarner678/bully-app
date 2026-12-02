---
name: verify-mobile
description: Verify the Bully mobile app before calling work done or opening a PR. Runs typecheck, lint, and a production JS bundle export, and reports the results.
---

# Verify mobile

Run from `mobile/`. Install dependencies first if `mobile/node_modules` is missing (`npm ci`).

1. `npm run typecheck`: must exit 0.
2. `npm run lint`: must report 0 errors. Report the warning count; mention any new warnings in files you changed.
3. Bundle smoke test (catches broken imports and route files that typecheck misses):
   `npx expo export --platform android --output-dir <scratch dir outside the repo>`, then delete the output.
   It needs `mobile/.env` with the Supabase variables; if it's missing, say so and skip this step.
4. Once tests exist, run `npm test`.

Report one line per step: passed, failed (with the first relevant error), or skipped (with the reason). Never report "done" while a step fails.
