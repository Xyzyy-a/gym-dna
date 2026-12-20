# GYM DNA — release audit and competition positioning
**Audit date: 20 December 2026. Target: Best Insight.**

## Official requirements
- Hevy Labs opened 16 Dec 2026; deadline 16 Jan 2027 23:59 PST = 17 Jan 2027 08:59 CET (Poland). Judged features are frozen at submission. Winners announced 20 Jan.
- Eligibility: 18+, valid Hevy account, authorized developer access; Pro is waived during contest for integration creation. A single main category per project. Best Insight €1,000. Staff Favorite €2,500 and Community Choice €1,500 are automatic considerations for eligible completed entries; maximum €5,000 per project. €11,000 is the entire pool, not one project prize.
- Real OAuth integration (read-workout + read-exercise), judges must be able to connect their own accounts. Up to 10 accounts permitted for initial testing; obtain required review before general public availability. A static demo alone is not a qualifying submission. Hevy's published intake calls for working live link or install, repository and three screenshots.
- Complete official form, including privacy and technical disclosures. AI-assisted development allowed. External model use requires separate approval and actual retention/no-reuse verification. Leave model disabled for judging unless approved. Do not count synthetic accounts or manipulate Community Choice.
- Sources: [official rules](https://www.hevyapp.com/labs/rules/), [developer competition page](https://developers.hevy.com/labs), [auth and available scopes](https://developers.hevy.com/authentication), [developer terms](https://developers.hevy.com/terms), [promotion guide](https://www.hevyapp.com/labs/promotion-guide/).

## Positioning against existing products
Hevy itself already supports performance history, stats, comparisons and progress charts. Hevy Trainer creates personalized programs and recommends progression. Hevy Insights is an existing dashboard for Hevy API data. Generic dashboards, AI chat and routine builders are therefore not sufficient differentiators. Sources: [Hevy performance](https://www.hevyapp.com/features/gym-performance/), [Hevy Trainer](https://www.hevyapp.com/announcing-hevy-trainer/), [Hevy Insights](https://github.com/casudo/Hevy-Insights). Competitor search was representative, not exhaustive; future entries and judges' preferences are unknown. No exclusivity or prize probability is claimed.

**Pitch:** Turn a logged pattern into a decision you can test. The loop is (1) discover an association, (2) inspect actual unique matched pairs and missingness, (3) compare the separate chronological sample and strict subset, (4) plan a structured A/B comparison, (5) review its results or explicit inconclusiveness. Coach is supporting interpretation, Plan Lab an optional drafting tool, not the headline or a replacement for Hevy.

## Findings and remediation
| Finding | Remediated in this release | Residual risk |
|---|---|---|
| A newly created experiment was 0/8 with no way to experience completion in static demo | Isolated synthetic rehearsal applying the same deterministic engine; positive, negative, zero and incompatible cases, next step and exact pairs | Real users still must complete ordinary eligible sessions; real results cannot be simulated or guaranteed |
| Eight accepted sessions could look complete even if four valid pairs were unavailable | Explicit inconclusive result, no green success badge, no request to do extra sessions | Matching strategy can still leave limited pairs; context may be unmeasured |
| Repeated direction used only median signs | Two-thirds directional agreement in both samples; strict exact-reps/recorded-RPE subset; no confidence score | Observational association; no causal/statistical independence claim |
| Unknown set order, duplicate set indexes, malformed supersets or missing exercise identifiers can reduce trust | Conservative exclusion; warnings | Some API records may be excluded; actual API needs live validation |
| Pagination can duplicate a row and miss another without total count changing | Verify expected total and distinct IDs across returned pages, reject and retry on inconsistent snapshot | Updates without any total or ID change can still occur mid-import; snapshot not atomic |
| Live data could return after switching demo or disconnect; 401 could leave old visible data | Request-version guard, auth-ended event, clear live user UI | Cannot prevent external revocation while offline until next authorized call/cleanup; need deployment and operational audit |
| Generic planner and Coach overshadow main insight | Featured observation and explicit next decision prioritized; supporting tools retained | Unknown judge preferences |
| Large history Cartesian pairing | Restrict candidates by sorted date neighbourhood | Dense pathological logs and request duration remain subject to limits; full safety/load test requires deployment |

## Final release acceptance (must be executed with real accounts)
1. Confirm eligibility and use approved scopes in the developer portal; create an OAuth app with the final HTTPS redirect URI.
2. Run Supabase migration, configure reviewed privacy notice and provider/retention terms, encryption and cron secrets in Vercel. No secrets in repo, demo, screenshots or chats.
3. Deploy production, check HTTPS, privacy, cron and logs. Verify database back-up deletion process and retention with provider; review security and GDPR details.
4. Sign in with authorized test account A, then B in a separate browser; confirm distinct histories, plans and experiments. Verify denied authorization, expired/rotated token, revoked access, disconnect/erase, refresh after edit/delete, read-only scopes. Test on mobile and desktop. Ask testers to evaluate whether the insight changed an actual decision; no private data in shared feedback.
5. Apply for needed integration review. Confirm judge accounts can connect and testing slot availability. Keep optional provider ranker off unless separately approved.
6. Have a stranger follow the 60-second walkthrough. Submit the real live URL, exact reviewed repo commit, three screenshots and installation/testing instructions before the deadline. Do not submit a pretend-live HTML demo.

## Honest limits
No live OAuth credentials, external provider credentials, Vercel or Supabase production deployment were supplied for this audit. Actual user account connection, real production permission review, legal compliance, production security and end-to-end network behavior are not certified. Local automated checks and mocked live-account browser tests are not a substitute. No probability of victory can be responsibly estimated without the submitted entry pool and judging results.

## Follow-up audit
The same-load view provides an alternative when order never changes. With fewer than three comparable earlier sets it withholds the numerical comparison. A zero rep difference is rendered as “Unchanged”. For experiments, distinguish sequence acceptance from matching, inspect the unpaired rows and use the explicit next exercise order. Searching evidence now updates the displayed detail and clears it when no rows match. The mobile evidence grid constrains the pair table to its own scroll area.

Verification includes three repeated automated runs with a local disposable PostgreSQL cluster, three Chromium passes, and network-disabled standalone HTML at three widths. Live connections in browser tests are simulated. Browser width checks are Chromium emulation, not certification on physical devices or other browsers.
