# DNA Coach — evidence-backed coaching architecture

## Product and user flow
1. Select the Coach demo (24 fully generated workouts) or open DNA Coach from the dashboard. Three example movements show a stable median (possible plateau), a falling recorded output, and a rising output.
2. Select your goal and a focus exercise. The goal changes recommendation priorities, not underlying observations.
3. Choose a suggested question or type an English/Polish query. Local intent classification supports progression, exercise order, alternatives, logged volume/frequency, spacing, and experiment results. Unsupported questions return a clear limitation, not a fabricated answer.
4. Inspect the original matched-set evidence, exercise alternatives, and concrete experiment option. A recommended order test opens the existing Experiment Lab; future synced logs update its result.
5. The Coach never modifies Hevy workouts or routines, prescribes a specific training load, or claims to measure recovery or muscle growth.

## Progress algorithm
Anchor all windows to the latest *logged workout*, not current time. No claim about the user's real-time training status. For each eligible loaded movement, deduplicate workout IDs and group the last 84 days of normal/failure first sets by exact exercise composition, order before target, position, repetitions, RPE (unknown is its own stratum), set type, and prior work-set counts. Exclude ambiguous order and supersets. Select the most recent comparable group with ≥8 sessions across ≥28 days, a set within 21 days of the latest workout and no internal gap over 21 days. After recentness, prefer larger groups and deterministic tie-breaker.

The score is Epley estimated 1RM, not a measured max. Compare medians of first four and last four disjoint sessions. Each trend exposes those eight sets. Calculate relative median change, four-set window IQR expressed relative to the overall group median, and range of chronological block medians. Heuristic thresholds:
- Window IQR >5%: mixed trend.
- Change ≥+2%: progressing logged output; ≤−2%: lower logged output (provided IQR ≤5%).
- Absolute change <2%, with block-median range ≤5%: possible plateau. Otherwise mixed.
- Fewer eligible sessions, changed context, large gaps, or too little time: insufficient data; stale movements are separately labelled.
These thresholds are conservative engineering heuristics, not validated clinical/scientific cutoffs; no confidence score or causal claim. An apparent plateau can be unrelated to training quality. Missing effort, technique, gym equipment, goal, load prescription, sleep, actual recovery, and unlogged exercises affect interpretation.

## Workload
Two consecutive 28-day UTC periods end at the start of the latest logged workout day (exclude the incomplete latest day). Eligible normal/failure rep-based sets count toward the template primary muscle only; warmups, dropsets, unknown type, missing records, duplicated set indices and unknown primary muscles are excluded or separately counted. Count distinct workout days per muscle. Only flag changes when the recorded history spans the full 56-day period, previous count >0, sets differ by ≥25% or days by ≥3. These are review prompts, not exercise prescriptions. Missing logs remain possible even in a long history; neither total volume nor direct/indirect stimulus is measured.

## Recommendation rules
- Plateau/lower output: review progression, context, effort; optionally test different comfortable rep range or familiar exercise under its own baseline. List up to three actually logged loaded movements sharing the same primary muscle; this is not biomechanical equivalence or suitability.
- Order or spacing: recommend a test/review only for an existing separate later-sample repeated-direction finding; link original finding. No order inference for fixed routines.
- Volume/frequency: review detected changes or missing records; do not infer neglected muscles, add sets, prescribe training frequencies, or adjust rest automatically.
- Follow-up: read existing Experiment Lab configurations. Until four matched pairs are available, no result. A completed sequence without four compatible pairs is explicitly inconclusive; do not request extra workouts. Thereafter describe the observed difference, including near-zero; no causal validation.
- No AI-generated stats, model-confidence percentages, inferred injury, readiness, or physiological measures.

## Local mode versus real model
Local mode is a deterministic expert system and question router. It functions offline and on live synced data without external provider access. Do not market the local mode as an LLM or pretend the synthetic examples represent actual people.

Optional model mode uses a server-side OpenAI Responses API adapter, implemented but disabled by default. It ranks up to 3 of 12 candidate cards generated from the currently authorized user's data, by topic and goal. The only provider payload is bounded typed facts (e.g. observed change, pair counts, samples, state), category, anonymous array index, and selected goal/topic. No raw workout history, exercise names, user identifiers, free-text questions, credentials, or experiment names are sent. Even derivative facts can be personal Hevy Data and are treated as such. The model's strict JSON index selection is validated locally; no model prose or generated facts are rendered. Invalid response, refusal, provider error or timeout falls back to local cards. The server verifies identity, origin, consent, request body, current exercise ID, and database account-level cooldown before making a provider request.

## Activating optional AI — not enabled in the release
Hevy requires approval for AI features and material changes. See https://developers.hevy.com/terms (sections 4–6 and 8). Do not enable the external model until the integration and intended recipient/data flow are approved. User authorization and a legal basis are separate. Before activation:
- Disclose OpenAI and the real data retention duration, applicable transfers/processor arrangements, lawful basis, and applicable data rights. Maintain no-training/no-reuse configuration.
- Obtain and verify OpenAI Zero Data Retention (ZDR) for the actual project and chosen compatible model/endpoint; verify the agreement and no data sharing/training opt-ins. The Responses API uses `store:false`, which alone does not ensure ZDR. See https://developers.openai.com/api/docs/guides/your-data and https://developers.openai.com/api/docs/guides/structured-outputs.
- Apply the idempotent db/schema.sql migration (adds nullable last_ai_request_at on existing connections).
- Set AI_HEVY_APPROVED=true, AI_ZERO_RETENTION_VERIFIED=true, OPENAI_API_KEY, OPENAI_MODEL (structured outputs-compatible and ZDR-eligible), and user-facing AI_RETENTION_NOTICE in server secrets. These flags are operator attestations, not automatic certification. They must be left false until actually verified.
- Ensure access is restricted to authorised users. The user must actively consent for each request. No background AI job, no persistent prompts or responses, no cross-user pooling. Cooldown metadata is deleted with the account.
- Run a genuine authorized live test, reviewing provider telemetry, data minimization, failure modes, account isolation, budget/rate limits, provider retention and deletion commitments. If any requirement cannot be satisfied, leave local mode only.

Tests use mocks for the model and Hevy network; no commercial API key has been used and the provider’s production compatibility has not been independently demonstrated.

## Plan Lab context
See [PLAN_LAB.md](PLAN_LAB.md). Users may create and explicitly link a draft movement to the existing Coach audit. Future AI context is available through the pure planContext() function, but is not sent to the existing model ranker. Activation of any new plan-related AI data flow needs separate review and explicit consent.
