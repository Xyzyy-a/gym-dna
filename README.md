# GYM DNA

**Your workouts leave clues.** An independent, read-only Hevy companion and personal performance laboratory built for **Hevy Labs / Best Insight**.

Does your bench press change when you do incline presses first? GYM DNA compares similar workouts from your own Hevy history. Inspect the paired sessions, test both orders and decide whether the pattern is worth following.

- [Try the interactive demo](https://gym-dna.vercel.app/demo) with fictional workouts. Choose **Try the 45-second demo** to follow Alex from a finding to a four-session pilot.
- [Connect your Hevy account](https://gym-dna.vercel.app/connect) to analyze your own workouts after authorization and a successful import. The integration is read-only.
- [Read the judge walkthrough](docs/SUBMISSION.md) for the full experiment and recording instructions.

Two matched pairs give a preliminary result. Exercise order alone cannot explain a change in performance. The analysis works without an external AI provider.

GYM DNA is independent and is not affiliated with or endorsed by Hevy.

## Run locally

Requires Node.js 22+ (tested with Node 24).
```bash
npm ci
npm run dev -- --hostname 127.0.0.1
```
Open http://localhost:3000 (or http://127.0.0.1:3000). The default workspace is visibly marked **SYNTHETIC DEMO**.

```bash
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```
For a preinstalled Chromium set CHROMIUM_PATH to its executable. Playwright starts the production build on 127.0.0.1:3000. Use a disposable database for the optional Postgres test suite: see TESTING.md.

## What to try (judges)

**Public entry:** https://gym-dna.vercel.app/demo. The root redirects anonymous visitors on the server, before JavaScript executes. Signed-in users keep their live workspace; OAuth callback status remains visible. The demo never reads an account session or private history.

**First visit:** the overview leads with one observation and one next action. The matrix and strength history remain easy to reach; detailed methodology, additional statistics and specialist tools are expandable. Sparse histories show the available next steps directly. No analysis or training records are removed by this layout.

**Data source:** every sandbox view explains that the displayed records are fictional and personal results become available after Hevy authorization and successful import. The connected workspace does not display fictional charts while checking the account or importing data; a failed first import can be retried, and an empty account explicitly reports that there are no workouts yet.

**Release guard:** retain the current production commit as a rollback branch. Before merging any release, run the full CI suite including the anonymous no-JavaScript redirect, exact synthetic matrix, four-session pilot-to-Coach, eight-session scenarios, consent route and mobile tests. Verify the Vercel Preview and then the production /demo; never promote an older build or publish private training records. Use the same canonical URL in the submission and shared demo invitations.

1. Open the dashboard and select **Bench Press**. Review the featured order observation and strength history. Switch between **Pattern demo**, **Fixed routine demo**, **Coach demo**, and **Return demo**. Research readiness shows coverage, RPE, and a descriptive progress comparison even when no order association is supported. Use Plan test from coverage to create a hypothesis. All examples are synthetic. History Bridge automatically searches earlier training records when recent evidence is thin or interrupted: select Return demo to see exact archived sets before a 91-day gap and the two recent sessions. The panel clearly separates historical comparisons from current trends.
2. Select **Explore evidence**. Inspect the paired sessions and the separately held-out later observations.
3. Open **Interference Map** and select a related exercise.
4. Open **Workout Autopsy** and change the workout using the selector.
5. Open **Recovery Patterns**. These are elapsed gaps, not physiological measures.
6. In **Experiment Lab**, create an order experiment from an evidence card or the New experiment button. The demo includes a sample in-progress experiment. New demo experiments are temporary and do not pretend to have live data.
7. **DNA Coach** audits progression, workload and training days; asks locally routed questions; suggests evidence-backed tests and alternatives. Choose **Coach demo** for a possible plateau, declining and rising results. The external AI option is disabled by default. Read docs/COACH.md.
8. **Plan Lab** creates a healthy-adult training draft based on goal, experience, equipment and weekly schedule. Edit, save, export, and explicitly link a movement to Coach. See docs/PLAN_LAB.md.
9. Settings provides live connection, manual resync, privacy details, and disconnect/deletion.

## Set up real Hevy integration

1. Register an OAuth app at https://developers.hevy.com/. Choose ONLY `read-workout` and `read-exercise`. OAuth scopes are configured in the Hevy portal; GYM DNA never calls write endpoints. Select testing/integration review per the current Hevy program.
2. Create a Supabase PostgreSQL database. Apply (or reapply for upgrades) `db/schema.sql` in its SQL editor. This enables RLS, revokes browser roles, and uses no public policies. Create a restricted server role with access only to these two tables (or use the Supabase server database connection during private testing). Use encrypted TLS database connections and provider-recommended CA settings; do not disable certificate checks. For Supabase URLs, `npm run build` obtains the documented public CA and Vercel production builds verify TLS with a read-only query. Export DATABASE_URL before building a locally configured Supabase deployment.
3. Copy `.env.example` to `.env.local`; set the values privately. Generate independent secrets using `openssl rand -base64 32`. Do not send secrets to a chatbot, paste them in GitHub or include in screenshots.
4. Set `APP_URL` to the canonical origin (HTTPS except localhost). Register exactly `APP_URL/api/oauth/callback` in the developer portal. Set HEVY_CLIENT_ID, HEVY_CLIENT_SECRET, DATABASE_URL, TOKEN_ENCRYPTION_KEY, CRON_SECRET. Fill the actual PRIVACY_OPERATOR, PRIVACY_CONTACT, PRIVACY_PROVIDERS (including hosting/database and transfers) and PRIVACY_LEGAL_BASIS after reviewing your data obligations. Live connecting is blocked until these are supplied. Do not invent legal disclosures.
5. Start the server, open Settings and choose Connect with Hevy. The consent screen is required before OAuth; the server records the current consent version and successful authorization time on the account and erases the receipt on disconnect. Apply `db/consent.sql` when upgrading an existing deployment. Authorize your own Hevy account, test the complete round trip, inspect imported data and compare numerical results with the original logs.
6. Test token expiry and refresh; log or edit a workout in Hevy, then click Sync and verify updated data. Delete a test workout in Hevy and verify it disappears at the next successful snapshot. Test disconnect with two separately authorized accounts and verify the database deletion and account isolation.
7. Apply for integration review early. The competition's pre-approval testing is limited. Judges need to use their own Hevy accounts; make sure access is approved or they are accommodated by the organizer.

## Deploy on Vercel

1. Create a **private** GitHub repository, commit the source (not .env.local/node_modules/.next), and import it into Vercel. Build command: npm run build. Project root: this directory.
2. Add the environment variables from .env.example in Vercel settings, using a secure canonical deployed URL. Register its exact callback URL at Hevy.
3. Redeploy after configuration. The cron in vercel.json checks stale sessions and Hevy revocation daily. Configure CRON_SECRET and verify cron delivery; monitor runtime and rate limits for the selected Vercel plan. Cleanup checks up to 100 connections per run; if scaling past private testing, add a paged, monitored queue/refine retention before onboarding.
4. Run live acceptance tests. Confirm the full import finishes within hosting limits for long histories. The snapshot fetch is deliberately complete and may need a background job or pagination UI for very large histories.
5. Review the privacy notice and applicable data protection requirements; establish processor agreements and retention/deletion policy. Do not publish live integration while disclosures or required review are incomplete.

## Architecture

Dashboard, Experiment Lab and Coach use the same matched sessions. `lib/experiment-progress.ts` evaluates each experiment once per input change, then checks decisions against the current evidence. Only synthetic datasets can use rehearsals and local decisions.

- **Next.js / TypeScript** App Router, CSS/Tailwind 4, local shadcn-compatible Button/Card, Lucide, Recharts.
- **lib/analytics.ts**: pure deterministic eligibility, matching, evidence and experiment tracking. No LLM required.
- **lib/normalize.ts**: validates raw typed fields, dates, duplicates, exercise templates, set categories and ambiguous exercise order.
- **lib/planner.ts**: curated exercise catalog, deterministic plan generation, validation and structured plan context.
- **docs/PLAN_LAB.md**: planner methodology, knowledge sources and future AI boundary.
- **lib/coach.ts**: deterministic progress audit, workload counts and recommendation rules.
- **lib/server/coach-ai.ts**: optional, gated and validated model ranking.
- **docs/COACH.md**: Coach methodology, privacy constraints and activation checklist.
- **lib/demo.ts**: fully synthetic data with known programmed relationships.
- **lib/server/hevy.ts**: OAuth token exchange and read-only allowlisted paginated API requests.
- **lib/server/store.ts**: Postgres joins session → account, AES-256-GCM encrypted account-bound tokens and experiments, transactional refresh locks, deletion.
- **app/api/**: OAuth authorization/callback, status, snapshot sync, experiment CRUD, disconnect and cron cleanup.
- **db/schema.sql**: server-only tables and RLS.
- **docs/METHODOLOGY.md**: analysis details and limits.
- **docs/SUBMISSION.md**: contest description, demo script, and submission checklist.

### Security and sync design

OAuth requires an explicit same-origin consent POST before creation of a state value bound to the current consent version. OAuth state is a random, short-lived, HTTP-only SameSite=Lax cookie verified at callback. Opaque application session secrets are stored as hashes; secure host-only cookies are used on HTTPS. Credential rotation is serialized in a row lock; replacement credentials are committed before further API calls. POST/DELETE routes enforce canonical same-origin requests. No credentials enter client code.

Full snapshot synchronization replaces the in-browser dataset. Workout logs are not persisted to PostgreSQL, and no server-side workout cache is held between requests. API errors do not silently report successful import. Manual sync reads all current pages; this accommodates edits and deletions at the next successful import without relying on event schema assumptions. The optional model ranker is off by default and may be activated only after Hevy approval and verified retention controls. Local Coach sends nothing externally. No workout write endpoints or webhook registration. Real experiments and user-authored plan drafts persist encrypted; demo experiments are intentionally session-local.

Disconnect deletes the server connection, tokens, experiments, saved plan drafts and all application sessions for that Hevy user. The user must also revoke the integration in Hevy settings; the public OAuth documentation does not specify a revocation endpoint. API authorization failures and scheduled checks detect revocation; monitor scheduled cleanup and provider backup policies.

## Scope / limitations

This is a deployable MVP, not a fully audited or externally approved service. Live OAuth requires credentials and an actual Hevy account. Exercise comparisons use external load and 3–10 reps; bodyweight, assisted, timed and ambiguous sessions are excluded. Results are exploratory associations, not causal findings, medical advice, readiness, injury prediction or hypertrophy estimation. Missing RPE is exposed. See methodology.

Official references:
- https://developers.hevy.com/docs
- https://developers.hevy.com/authentication
- https://developers.hevy.com/terms
- https://www.hevyapp.com/labs/rules/

## Portable offline demo

For a standalone HTML preview requiring neither Node nor a server, open the delivered GYM-DNA-demo.html in a modern browser. It is generated from the same React UI and analysis modules. Offline mode uses only synthetic data, makes no Hevy request, and keeps demo changes in memory. Rebuild with `npm run build && npm run build:demo`.

### Language / Język

GYM DNA starts in English for the contest. Use the **EN / PL** selector in the top bar to switch instantly to Polish and back. The selection is retained in browser storage when available; switching does not reset a plan, experiment, filter or current screen. The offline demonstration has the same selector. Original user-entered names and Hevy log identifiers remain intact; generated plan exports follow the chosen language. See [localization notes](docs/I18N.md).

### Competition audit
See [release audit and live acceptance checklist](docs/CONTEST_AUDIT.md), [judge walkthrough](docs/JUDGE_WALKTHROUGH.md), [test report](docs/TEST_REPORT.md), and the three synthetic screenshots in docs/judge-screenshots. The isolated Experiment Lab rehearsal illustrates negative, zero, positive and inconclusive outcomes but cannot replace live authorized judge testing.

### Final submission checklist
Use [Final readiness and post-approval checklist](docs/FINAL_READINESS.md), [submission copy](docs/SUBMISSION.md) and [judge walkthrough](docs/JUDGE_WALKTHROUGH.md). The application deliberately does not bypass Hevy's review or account limits.
