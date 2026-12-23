# Hevy Labs submission package

## Entry
Project: GYM DNA
Main category: Best Insight
Tagline: Discover the hidden patterns in your training.

**Canonical judge link:** https://gym-dna.vercel.app/demo
**Connect your own Hevy account:** use **Analyze my workouts** in the demo, or https://gym-dna.vercel.app/connect. No API key or secret required. Guest visits to the configured production root go to the judge demo; an authorized account stays in its own workspace. The demo never imports private training data.

GYM DNA uses read-only Hevy OAuth to compare analogous first work sets, surface recurring relationships between exercise order and observed strength performance, and explain the evidence behind every finding. Users can inspect matched workout pairs and later observations and plan a two-variant personal training experiment. The deterministic engine exposes insufficient data, uncertainty and limitations, rather than inventing causality. Research readiness identifies when a fixed routine cannot answer an order hypothesis and lets the user plan a comparison. The demonstration contains four entirely synthetic scenarios: a repeated order pattern, a fixed routine with no order variation, a Coach case with plateau, decreasing and increasing recorded output, and a return after a gap. History Bridge automatically finds comparable archived sets even when recent history is sparse and displays their dates, loads, effort and limitations; historical references are not promoted to causal findings or plateau diagnoses. DNA Coach reviews comparable progress, logged workload and training-day trends; it answers supported questions and links suggested changes to evidence and experiments. Plan Lab creates editable, goal- and equipment-aware training drafts, displays movement-pattern coverage, and allows explicit links to comparable logged exercises in Coach. It is not a workout tracker and does not write Hevy routines. No external model is needed for the submission. The optional provider-based prioritizer is disabled until specifically approved and configured; plan context is not sent to any model. The personal result export creates a local PNG for the user; native sharing is reserved for the synthetic demo. Friend comparisons use voluntarily entered non-Hevy information only. No public leaderboard or cross-account data processing.

## Judge walkthrough

Choose **Try the 45-second demo** on /demo. Alex and all demonstration workouts are fictional. Compare the first working set of Bench Press with Incline Dumbbell Press before versus after it. Use **See four sessions** and **Run simulation**. The two simulated comparisons give an initial signal, not proof. Open **Alex’s evidence** to inspect the matched sessions. To try the full workflow choose **Start 4-session pilot**, **Save experiment**, **Simulate all four**, then **DNA Coach**. The quick tour by itself saves nothing.

For your own data choose **Analyze my workouts**. Authorize read-only access and sync. If the order has never changed, check the suggested comparison for your next workout. No comparison is not a zero effect.

## Recording

After npm run build and npm run start on port 3000, run `npx playwright install chromium` and `node scripts/record-demo.mjs` in another terminal. Use only the freshly captured images and video from contest-media, after visual review.

## 60-second pitch (record only verified features)
You've logged hundreds of workouts. You know your personal records. But do you know which parts of your workout structure are associated with your performance? Meet GYM DNA, your personal training performance laboratory built for Hevy. It compares similar sessions from your own workout history, shows the exact evidence and identifies what remains unknown. With Experiment Lab, you can turn a personal hypothesis into a structured comparison, tracking subsequent results through Hevy. If your routine never changes, GYM DNA tells you what your history cannot test and gives you an experiment starting point. Even after a long gap, History Bridge searches your own archive and shows what can honestly be compared. DNA Coach flags possible plateaus, suggests alternatives and checks experiment results without inventing causal explanations. No invented confidence scores, no cross-user benchmarking. Hevy helps you track your workouts. GYM DNA helps you understand them.

## Screenshots to submit (synthetic only)

Ready-to-use screenshots: [discovery](judge-screenshots/01-discover.jpg), [evidence](judge-screenshots/02-evidence.jpg), [test result](judge-screenshots/03-test-result.jpg).

1. Overview with a clearly labelled synthetic finding, or your own authorized data.
2. Evidence Explorer with matched-pair evidence and later observations.
3. Experiment Lab with the completed, clearly labelled synthetic rehearsal and its measured paired differences.
Never include credentials or another person's private history.

## Before submission
- Confirm eligibility (each participant must be 18+); deadline 16 January 2027, 23:59 PST / 17 January 2027, 08:59 CET.
- OAuth is registered and the owner account has previously used the live production connection. Wait for integration review approval; confirm a new independent account can connect. Leave external model disabled unless its approval, disclosures and retention controls are verified.
- Complete separate-account acceptance tests, verify Hevy review approval and provider retention/contract obligations.
- Deploy to HTTPS and supply working judge instructions in README.
- Provide repo link, live link and three actual screenshots.
- Submit official form, selecting Best Insight, only after the owner confirms the final submission.
- Freeze exact reviewed commit before deadline.
- Share genuine demo footage if promoting; do not manipulate connection counts.

Official rules https://www.hevyapp.com/labs/rules/

Official submission: https://form.typeform.com/to/CEbSAyiA. Apply for any required integration review in Hevy Developer Portal. Ensure reviewers have access to the repository without secrets. For sparse evidence show the dated pair cards; for a new live experiment show Historic starting point, copy the next variant, log a real workout in Hevy and sync. Old records do not count as executed experiment sessions.
