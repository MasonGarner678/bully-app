# ADR 0005: Bot protection for Auth (Cloudflare Turnstile evaluation)

- **Status:** Proposed. Waiting on the founder. Per the remediation sprint of 2026-12-07, **do not integrate Turnstile yet**.
- **Date:** 2026-12-07
- **Refines:** ADR 0003 §5 (CAPTCHA and rate limits)

## Context

Bully creates an anonymous Supabase user on first launch (ADR 0003). Anyone can call that endpoint with the public anon key, from a script, not just from the app. Without bot protection:
- an attacker can create unlimited users and rows (database growth, cost);
- they can spam the OTP email endpoint, which burns the SMTP quota and the sender's reputation;
- they can enumerate which emails have accounts by sending sign-in codes.

The Phase 3 hardening (migration `20261207130000`) already closes several of these:
- sign-up refuses anything that isn't anonymous, Apple or Google (fail-closed hook);
- passwords are disabled;
- email codes are sent only to existing accounts (`shouldCreateUser: false`) or to the signed-in user's own upgrade.

**What is still open is volume:** mass anonymous sign-ups and OTP sends.

Supabase Auth supports exactly two CAPTCHA providers, **hCaptcha** and **Cloudflare Turnstile**. Once one is turned on in Auth settings, GoTrue rejects the protected requests that come without a valid `captchaToken`. Both providers are free at Bully's scale. Neither adds a Supabase service, so ADR 0001 is respected.

## Turnstile on native mobile: findings

Source: Cloudflare's "Mobile implementation" docs, checked 2026-12-07.

1. **Turnstile does not run natively.** There is no iOS or Android SDK. Cloudflare's documented approach is a **WebView** that loads a web page hosting the widget, then passes the token back to the app.
2. **The WebView has requirements.** JavaScript and DOM storage must be on. The Cloudflare challenge domains must be reachable. The User-Agent must be consistent, and the page's domain must be registered for the site key.
   - Bully would need `react-native-webview`, a new native dependency.
   - It would also need a hosted page on a domain the site key allows. Bully has no web domain today, so this is new infrastructure, which the founder said not to provision.
3. **Most of the time users see nothing.** "Managed" mode only shows an interactive challenge when it is suspicious. Even so, the WebView adds a delay to the first launch, and first launch is when Bully signs the user in anonymously.
4. **Offline first launch.** Bully works offline (local-first). With CAPTCHA on, the anonymous sign-in fails until a token can be obtained. The app already treats "no session" as local-only, so nothing breaks, but sync starts later.
5. **It is not app attestation.** Turnstile measures the browser environment inside the WebView. It does not prove that the request comes from a genuine Bully binary. A determined attacker can run the same web page in a headless browser.

hCaptcha has the same WebView model. A community React Native wrapper exists, but it is also WebView-based. There is no meaningful difference for native apps.

## Options

| Option | Protects | Cost and effort | Native fit |
|---|---|---|---|
| A. Turnstile via WebView | anonymous sign-up, OTP, sign-in | free; needs a hosted widget page and a domain, plus `react-native-webview` | workable but indirect |
| B. hCaptcha via WebView | same | free tier; same hosting needs | same as A |
| C. Auth rate limits only (dashboard) | caps per-IP volume of sign-ups, OTP and verify | free, no code | native-agnostic; weak against distributed IPs |
| D. App Attest (iOS) / Play Integrity (Android), checked in an Edge Function before issuing sessions | proves a genuine app on a genuine device | free; needs a custom sign-in path (Edge Function + Admin API), and GoTrue can't check it natively | strongest native fit, most work |
| E. Do nothing until abuse appears | – | – | – |

## Recommendation (for the founder)

1. **Before public launch:** turn on Supabase Auth **rate limits** (option C).
   - This is a dashboard change, so ask first.
   - Set it with the SMTP decision, because OTP limits depend on the provider.
2. **At launch:** add **Turnstile through a WebView** (option A), on the endpoints GoTrue protects.
   - Choose Turnstile over hCaptcha: it has no image puzzles for most users and is free without a usage tier.
   - Prerequisites: a domain for the widget page, and the founder's approval of the new native dependency and the hosting.
   - Verify on the local stack (`[auth.captcha]` in `config.toml`) which endpoints require the token in the GoTrue version in use. That includes ID-token sign-in, which Apple and Google use.
3. **Later, if abuse continues:** consider App Attest and Play Integrity (option D) as a separate ADR.

**Not done in this sprint, by instruction:** no Turnstile code, no site key, no dashboard change.

## Consequences

- The app's first-launch flow must tolerate a slow or failed token fetch. It already does: no session means local-only.
- Integration tests that sign in anonymously must use the provider's test site keys, or keep CAPTCHA off locally.
- Turnstile adds a third-party dependency (Cloudflare) to sign-up. If Cloudflare is down, new anonymous sign-ups stop, but existing sessions keep working.
