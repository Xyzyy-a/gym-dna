# GYM DNA · Judge walkthrough

Use /demo for the isolated, synthetic sandbox. The root route may sync a signed-in account. No real athlete or community statistics are included.

1. Choose Bench Press. The first work set is typically lower when incline press comes first in this generated history. Open Explore evidence. Inspect individual workouts, the strict subset and the later sample.
2. Open My DNA. Change the comparison from 30 to 90 days. In the matrix read across from the preceding exercise to the measured lift. Select a cell for the analysis in that period. A dash is not zero.
3. Choose Plan an experiment and save the proposed order test. In the Lab use Simulate all eight. Compare the pairs before applying a rule. The simulation demonstrates the method independently of the historical sample.
4. Open DNA Coach and inspect the sandbox rule. Undo it in the Lab. Try the equal, opposite and incompatible scenarios. Reload to clear the sandbox.
5. In My DNA open Share result. Names are opt-in. The PNG is generated locally. A Community invitation on the main web app links to a generic protocol only.

## Suggested 45-second narration

“Your training history can suggest a question. Does exercise order matter for your bench press? In this synthetic case, GYM DNA finds a difference of about five percent. Every dot takes us back to a matched comparison. We can check later sessions and see when the evidence is too thin. Now let's plan a personal A/B test. I'll simulate eight workouts, inspect the pairs and choose whether to save the rule. The Coach can use that decision. When the evidence changes, the rule needs review. No leaderboards, no automatic changes to Hevy. Discover a pattern, test it, and decide what to do next.”

## Evidence and personal decisions

- L1 covers small, mixed or inconclusive comparisons. L2 needs six pairs, an absolute median of at least two percent, two-thirds agreement and no opposite nonzero strict median. L3 uses the engine's repeated direction checks plus full main-sample RPE and a computable strict median. Grades are descriptive.
- The analysis still screens up to forty targets and five candidate factors per target. No correction for all possible comparisons. Filtered windows are recomputed from workouts in the window only.
- After eight compliant order observations with exactly three matched pairs, the user may append one A/B block. Only workouts starting after the extension are eligible for the block. The entire sequence must finish. Matching is recomputed across accepted sessions. Fewer than three pairs cannot reach four by adding one pair.
- A rule requires four or more matched pairs, absolute median of at least two percent and at least 75% agreement. This is a decision aid, not causal validation. An explicit decision and SHA-256 digest are stored inside the account's encrypted experiment. The server recomputes from fresh history before saving. A changed digest suspends the rule.
- The profile compares 28-day UTC windows anchored to the last logged workout. Training days and weekly average sets cover the whole account. Strength and rep change use the selected exercise. First vs last reps need six same-load, same-effort sessions. This cannot measure physiological fatigue. The trend uses the existing 84-day Coach criteria.
- Weekly review compares the last seven logged calendar days with the preceding seven. Newly supported means reaching L2 or L3 compared with analysis before the window, not a causal discovery. No email delivery or background job.

## Deployment and limits

No new environment variables, grants or database tables. Run npm ci, npm run typecheck, npm test, npm run build, npm run build:demo, node scripts/verify-offline.mjs and npm run test:e2e. For database tests only use an isolated disposable database as documented in TESTING.md.

The live flow still needs a staging account smoke test for authorization, sync, a decision, a reload and disconnection. Never use a real account for destructive database tests. No public hosting of athlete results, profile matching, aggregate comparison, routine writes or authenticated showcase. Older screenshots and walkthroughs predate these changes.
