# Test instructions

`npm test`: deterministic calculations and sampling, data normalization and duplicates, mock Hevy API, token exchange and rotation payload, state/CSRF, encryption isolation, pagination and changed/deleted workouts.

`npm run build`: compile production application and strict types.

`npm run test:e2e`: run Playwright against the production demo; browser installation required, or CHROMIUM_PATH.

## Optional database integration
Use **only** a new disposable PostgreSQL database, never a production instance. Tests create/drop the two GYM DNA tables and truncate them between tests; they also create local anon/authenticated roles if absent.
```bash
TEST_DATABASE_URL='postgresql://...' TEST_DATABASE_DISPOSABLE=1 npm test
```
Tests validate database-level application identity routing, isolation, credential encryption, concurrent refresh serialization, and deletion after disconnect/revocation. Hevy network calls are mocked to protect credentials and make the tests reproducible.

## Live acceptance still mandatory
Test a real consent flow after creating your OAuth app, using your own account. Check callback URL, scopes, first import, expired token, edits/deletions via sync, consent rejection, connectivity/rate limits, two-account isolation, database deletion, revocation from Hevy and daily cleanup. Inspect browser developer tools to ensure no credentials are exposed. A mock API cannot prove current Hevy compatibility, review acceptance or full production security.

## Wcześniejsza wersja konkursowa — archiwalny wynik (2026-12-20)
- Vitest: 26/26 zaliczonych (w tym 3 testy PostgreSQL na odizolowanej lokalnej bazie, z symulowanym Hevy).
- Next.js: kompilacja produkcyjna i sprawdzenie TypeScript zakończone poprawnie.
- Playwright/Chromium: 4/4 zaliczone, w tym podstawowy przepływ odkrycie–dowody–eksperyment, nawigacja mobilna, stała kolejność ćwiczeń oraz generowanie zrzutów.
- Przed publikacją: obowiązuje sekcja Live acceptance still mandatory powyżej.

## DNA Coach tests
See docs/TEST_REPORT.md for current results. Tests cover comparable strata, missing values, noisy and stale history, plateaus, declining/progressing series, workout changes, volume/frequency, alternative selection, complete/partial experiments, question routing, AI gating, consent, rate limiting, invalid output, provider errors, local fallback, and frontend scenarios. The live provider is not called by tests.

## Plan Lab tests
See docs/PLAN_LAB.md and docs/TEST_REPORT.md. All supported generator combinations, editor validation, export, account-scoped encryption and browser paths are covered. No live Hevy writes are performed.

## Additional release checks
After building the production bundle and standalone HTML, run `node scripts/verify-offline.mjs` with Playwright Chromium installed. Optionally set CHROMIUM_PATH to an installed executable. This runs the actual HTML with network disabled at 1440, 390 and 320 px. Run `CAPTURE_SCREENSHOTS=1 npm run test:e2e -- --repeat-each=3` for repeated browser checks. Run Vitest against a disposable test database only, as described above.
