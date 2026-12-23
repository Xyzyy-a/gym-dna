# GYM DNA — competition release validation — 20 December 2026

| Check | Result |
|---|---|
| Next.js production build and strict TypeScript | Passed |
| Vitest including actual disposable PostgreSQL | 337/337 per pass, 3 passes (332 non-database + 5 database tests) |
| Playwright Chromium with production application | 26/26 per pass, 3 passes (78 executions, including screenshot and mocked connected-account checks) |
| Coach and Plan Lab viewport tests | 320, 390, 768, 1024 px; no horizontal page overflow or uncaught JS errors |
| Offline HTML, browser network disabled | Passed: Coach, Polish question, alternatives, fixed routine, mobile; Plan Lab generation, equipment limits, save/export; PL/EN preference, translated Coach, draft preserved on toggle, 320px overflow check; full rehearsal with positive/zero/inconclusive outcomes, no live data changes, zero HTTP requests and zero JS errors |
| Privacy scan of deliverables | Explicit source allowlist; no private history directory or real workout IDs |

## Covered scenarios
- Same-load anchor, exact previous context and unknown RPE, sparse accounts with 0/1/3 workouts, no stale evidence on search, experiment mismatch reasons and conflicting strict-subset results. The offline checks exercise discovery, evidence, completion, fixed-order history and incompatible sessions at 1440, 390 and 320 px.
- Competition audit: all four isolated experiment outcomes step-by-step through the real engine; no duplicate workout accepted; ambiguous set-order and malformed supersets excluded; directional agreement and strict subset; snapshot duplicate ID detected despite stable count; 1,400 synthetic workouts / 4,200 eligible session records; mocked browser revocation clears live data; Polish and English isolated demo at 320px. Final screenshot set in docs/judge-screenshots (synthetic only).
- Localization: clean-install English, switch to Polish and back without resetting the active screen or unsaved draft, persisted language, localized evidence, Coach, plan export and privacy, mobile 320/390/768 px.
- Plan Lab: 216 settings combinations, goal/equipment/level constraints, all layouts, manual edit/reorder/add/remove, validated reps/sets/rest, movement coverage and limitations, explicit same-movement links, export, same-origin API, encryption, user isolation and deletion.
- Submitted/edited/deleted workout snapshots; normalization, duplicate records, warmup/malformed records, matching with no relationship, ambiguity, fixed-order routines, RPE missing.
- Plateau, improving/decreasing logged output, noisy and U-shaped trends, outlier, stale history, large gaps, future dates, insufficient samples, changes in composition, repetition or effort, duplicate workouts, invalid score, empty dataset.
- Alternative exercise availability, different muscle groups, no valid alternative, primary-muscle workload counts, rep-only sets, duplicate sets, unsupported types, partial history, reduced logged volume and days.
- Order suggestions linked to evidence, complete/partial experiment results and near-zero result, English/Polish routing, unsupported question, exercise focus.
- AI off by default, verified approval gates, unauthenticated and cross-origin requests, consent, request body validation, account-level concurrent cooldown, foreign exercise ID, no evidence, no user-supplied evidence accepted, minimal provider payload, strict valid index response, refusal, malformed/invalid output, provider/network failure, verified local fallback.
- OAuth and API calls are simulated in repeatable tests. PostgreSQL database tests are real but use mocked external network dependencies.

The retained contest screenshots in docs/judge-screenshots show only synthetic data; obsolete captures remain recoverable in Git history. Coverage is broad but not an exhaustive proof of all real-world scenarios.

Not yet verified: real Hevy credentials, live authorization and scope approval, actual API response variations, deployed Vercel/Supabase infrastructure, integration review, full security/privacy audit, true external OpenAI request with verified ZDR/model/approval, contest submission. A local database test and mocked model do not constitute external approval or live deployment. External AI remains disabled until conditions in COACH.md are satisfied.

## Canonical judge release update
The production OAuth flow has previously been verified with the project owner's real Hevy session; the app's public demo is deliberately isolated from that session. The current release adds explicit guest routing to /demo and a consent entry point for real data. The automated test confirms configured guests reach /demo without requesting /api/data, and a cancelled OAuth callback still presents its error. The requested three synthetic matrix values are checked against the actual matching engine. Separate-account OAuth acceptance, Hevy review status, formal security/privacy audit and actual competition submission remain to be independently confirmed. Do not claim those are complete.

## Final readiness candidate — 22 December 2026

TypeScript, build, 385 local unit/route/algorithm checks, 49 Chromium functional checks (four optional screenshot checks skipped in the normal run), two explicitly run screenshot checks and standalone offline verification at 1440/390/320 px. Eight actual PostgreSQL checks are run by CI on a disposable database (not a production database test). See the final pull request's CI run for its result. Covered new cases: status service failure versus ended authorization, retry without showing fictional charts, malformed OAuth tokens, refusing credential-bearing redirects, early access-token 401 during scheduled cleanup, invalid grants versus temporary provider errors, and the explicit connection entry at the example matrix.

Production Supabase read-only metadata audit: both DNA tables have RLS enabled; anon, authenticated and service_role have no table SELECT/INSERT/UPDATE/DELETE rights; the backend role has the required CRUD rights. Supabase security advisor returned no lints. This audit inspected privileges only, not private records. The production owner session was confirmed in the previous release; independent account authorization and the live approval gate still require acceptance testing. No certification or complete vulnerability guarantee is claimed.
