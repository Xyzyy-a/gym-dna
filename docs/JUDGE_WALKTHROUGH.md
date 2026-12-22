# GYM DNA — 60–90 second jury walkthrough

## English demo flow
1. Open https://gym-dna.vercel.app/demo (or standalone synthetic demo to preview offline). English is the clean-install default. The dashboard starts with an explicitly synthetic pattern.
2. Point to the Bench Press association and the actual sample size. Say "associated with lower estimated first-set performance", not "causes weaker bench press".
3. Click **Explore evidence**. Inspect the exact first sets, median relative differences, data gaps, strict rep/RPE subset, and separate later observations. Mention the thresholds are engineering heuristics, not scientific confidence.
4. Click **Start 4-session test** on Overview (or **Start 4-session pilot** in the evidence detail), inspect the A/B/A/B sequence and recorded RPE requirement, save the hypothesis. In synthetic mode only, click **Simulate all four**. Review the preliminary result and updated Coach recommendation; no permanent rule is inferred from two pairs. The eight-session protocol remains available for a stronger personal test. The isolated rehearsal runs the actual matching algorithm on generated logs. Switch to **No observed difference**, then **Incompatible sessions** to show the engine does not make up a successful result.
5. On Overview expand **Meet Alex & other example scenarios**, then select **Fixed routine demo**. No order inference is reported if there is no variation. Then choose **Return demo**: show the 91-day gap in eligible logs, two new sessions and four archived sets. Explain that the -10.5% is a descriptive difference from older logged results, not current stagnation or a prescription to lift old weights. Coach demo is optional; show one plateau card and actual evidence if time allows.
6. On the demo, click **Analyze my workouts** and invite the judge to authorize **their own** Hevy account on the consent page. The real session review uses only their history. The synthetic rehearsal controls disappear on live data, and no training is written to Hevy.

## Suggested voiceover
"You already know your personal records. But does the order of your exercises change what you can actually do? GYM DNA finds patterns in your own Hevy history, then lets you inspect the matched sessions behind them. Here is a generated example: a lower first-set estimated strength result when another movement comes before it. We check the pattern against later sessions and more strictly matched repetitions and recorded effort. This is an association, not proof of cause. Instead of asking you to trust a black box, GYM DNA turns the observation into a personal two-variant experiment. This synthetic rehearsal demonstrates the result, including when there is no difference or not enough comparable pairs. Your real experiments are tracked from your authorized Hevy logs. Even after a gap, History Bridge finds comparable older records, shows the exact sets, and distinguishes reference points from a reliable trend. Hevy records your training; GYM DNA helps you ask better questions about it."

## Three images
- docs/judge-screenshots/01-discover.jpg — featured observation and actionable decision.
- docs/judge-screenshots/02-evidence.jpg — pair data, checks, separate later observations.
- docs/judge-screenshots/03-test-result.jpg — isolated synthetic rehearsal, completed personal test or preliminary four-session pilot with its recorded pairs.

Use the actual screenshots and label them synthetic. Do not claim a live connection until real OAuth has been verified. Do not submit a static HTML in place of the required working integration.

### Second check for the jury
On Overview expand Meet Alex & other example scenarios and choose Fixed routine demo. The same-weight card compares the most recent eligible set with up to five earlier matching sessions, using actual rep counts. Try Compare two orders, save the experiment, select Incompatible sessions, then Simulate all eight. Expand Why are sessions unpaired? to see which matching rule failed. The rehearsal is based on generated inputs. Actual outcomes depend on what the user logs.
