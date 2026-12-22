# GYM DNA / Hevy Labs — release and submission handoff

Main category: **Best Insight**. Public demo: https://gym-dna.vercel.app/demo. Real authorization: https://gym-dna.vercel.app/connect. Repository: https://github.com/Xyzyy-a/gym-dna. This is a read-only analysis companion, not a second workout tracker.

## What was reviewed and improved (22 December 2026)
- OAuth: explicit consent, state bound to the current receipt, exact-origin state-changing requests, HTTPS callback, server-only token exchange, rejected cross-origin redirects, malformed grant rejection, encrypted token storage, opaque hashed session cookies, serialized token rotation. A database outage must not appear as a disconnected account; the account check can be retried without displaying fictional personal history.
- Revocation: the scheduled check now attempts a serialized refresh on an early access-token 401 before removing a connection. Confirmed invalid grants remove the account and its sessions via cascade. Provider failures do not delete accounts. The check is bounded by the deployed execution limits; monitor cron success and backlog as usage grows.
- Production Supabase: RLS and table permissions were checked through read-only metadata, not private rows. Public/client roles lack CRUD privileges; the backend role has only the required DNA table grants. Security advisor returned zero lints. No schema migration or user-data changes in this candidate.
- Analysis: matched sets are one-use; same exercise, known order, similar rep/RPE and context, bounded dates, independent later sample when available, conservative minimum counts, no causal or clinical claims. The synthetic -4.8%/20, +1.2%/8 and -0.5%/6 examples are calculated from generated records. The reference variability is 2.4% from nine control pairs, not a guessed ±3% or confidence interval. Four sessions are a preliminary comparison; a full personal test needs four comparable pairs. A sparse history offers a useful next step without inventing evidence.
- UX: five main destinations, progressive disclosure, original green palette, the example matrix links to consent, each next step explicitly requests recorded weight/reps/RPE, distinct first import/empty states, bilingual mobile layout. Closed-loop result flows into Coach; accepted full-test rules can be undone. Friend comparison is self-reported only. Personal exports are generated locally for the user; native share is synthetic only pending explicit approval for broader disclosure. No public live data, leaderboards or automatic Hevy writes.
- Operational limitations: import is a complete snapshot, not an atomic provider transaction; on count/ID inconsistency the import is rejected. Large histories can hit provider and function limits. Production CSP allows inline Next.js hydration; no eval in the production policy. External AI must remain off until separate approval and processor/retention obligations are documented.

## Submission package
- [Submission text and recording script](SUBMISSION.md)
- [Judge walkthrough](JUDGE_WALKTHROUGH.md)
- [Methodology](METHODOLOGY.md)
- [Validation report](TEST_REPORT.md)
- [Discovery screenshot](judge-screenshots/01-discover.jpg), [Evidence screenshot](judge-screenshots/02-evidence.jpg), [Pilot result screenshot](judge-screenshots/03-test-result.jpg), all synthetic.
- Live privacy notice: https://gym-dna.vercel.app/privacy
- Official form: https://form.typeform.com/to/CEbSAyiA

## Polish owner checklist after approval (before submitting)
1. Sprawdź status w https://developers.hevy.com/ — akceptacja integracji musi być rzeczywista, nie tylko wysłany wniosek. Nie omijaj limitu testowych kont ani nie zwiększaj uprawnień.
2. Poproś jedną osobę, która nie autoryzowała wcześniej aplikacji, o własne połączenie z Hevy. Nie proś o hasło, klucz lub token. Nie używaj cudzych danych do zgłoszenia. Sprawdź import, osobisty widok, niezależność eksperymentów i po teście opcjonalne odłączenie; nie usuwaj istniejących danych właściciela.
3. Potwierdź wymaganą dokumentację operatora, umowy z dostawcami, retencję kopii zapasowych i działanie zaplanowanego sprzątania. Zgoda na integrację nie jest audytem prawnym ani gwarancją bezpieczeństwa.
4. Sprawdź, czy w aktualnym publicznym demo działa ścieżka: odkrycie → dowody → test 4 sesji → wynik → Coach. Nagrywaj tylko jawnie oznaczone dane demonstracyjne.
5. Uzupełnij oficjalny formularz po angielsku: kategoria Best Insight, link demo, link połączenia, opis z SUBMISSION.md, instrukcja i grafiki. Zweryfikuj wymagania formularza; nie wysyłaj żadnych sekretów. Uczestnik musi mieć co najmniej 18 lat.
6. Zapisz identyfikator finalnego wdrożenia i commit; wyślij dopiero po osobistym zatwierdzeniu zgłoszenia, najpóźniej 17 stycznia 2027 o 08:59 CET. Nie dodawaj ocenianych funkcji po zgłoszeniu; regulamin ocenia projekt w momencie zgłoszenia.

Review sources: https://www.hevyapp.com/labs/rules/ · https://developers.hevy.com/terms · https://developers.hevy.com/authentication
