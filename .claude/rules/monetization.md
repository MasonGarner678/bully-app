---
paths:
  - "mobile/src/features/plus/**"
  - "mobile/src/services/data/plusService.ts"
  - "mobile/src/services/data/entitlements.ts"
  - "mobile/app/plus.tsx"
---

# Plus / monetization rules

- Plus is a digital subscription sold in the app, so it must go through App Store / Google Play in-app purchase (the provider is not chosen yet; RevenueCat is the leading option). Do not add Stripe checkout for Plus.
- The client never decides that a user is Plus. Entitlement comes from the server (store webhook writing `entitlements` with the service role). The client may cache it for offline display only.
- Dev-only unlocks must be gated by `__DEV__` at the point where entitlement is computed, not only where the stub is written.
- Price points, trial length and the Plus feature list are product decisions: ask, don't invent.
