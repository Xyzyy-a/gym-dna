import {
  analyze,
  median,
  directionAgreement,
  experimentResults,
  strictSubset,
} from "./analytics";
import { progressTrends } from "./coach";
import type { Dataset, Session, Finding, Experiment } from "./types";
const day = 86400000;
export function level(f: Finding) {
  if (
    f.status === "Repeated direction" &&
    strictSubset(f.pairs).delta !== null &&
    !f.rpeMissing
  )
    return 3;
  return f.delta !== null &&
    Math.abs(f.delta) >= 2 &&
    directionAgreement(f.pairs, f.delta) >= 2 / 3 &&
    !(
      strictSubset(f.pairs).delta !== null &&
      Math.sign(strictSubset(f.pairs).delta!) !== Math.sign(f.delta)
    )
    ? 2
    : 1;
}
export function fingerprint(
  data: Dataset,
  ss: Session[],
  id: string,
  offset = 0,
) {
  const latest = data.workouts.at(-1)?.start;
  const end = latest
    ? Date.parse(latest.slice(0, 10) + "T00:00:00Z") + (1 - offset) * day
    : 0;
  const ws = data.workouts.filter((w) => Date.parse(w.start) < end);
  const recent = ws.filter((w) => Date.parse(w.start) >= end - 28 * day);
  const buckets = Array<number>(28).fill(0);
  const sets = new Map<string, number>();
  let missing = 0;
  for (const w of recent) {
    buckets[28 + Math.floor((Date.parse(w.start) - end) / day)]++;
    for (const ex of w.exercises) {
      const muscle = ex.template?.primaryMuscle;
      const unique =
        new Set(ex.sets.map((s) => s.index)).size === ex.sets.length;
      for (const s of ex.sets) {
        if (s.type !== "normal" && s.type !== "failure") continue;
        if (
          !unique ||
          !muscle ||
          ["unknown", "other", "none", "cardio"].includes(muscle) ||
          !s.reps ||
          s.reps < 1 ||
          !Number.isInteger(s.reps) ||
          (ex.template?.type === "weight_reps" && !s.weightKg)
        ) {
          missing++;
          continue;
        }
        sets.set(muscle, (sets.get(muscle) ?? 0) + 1);
      }
    }
  }
  const muscles = [...sets].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );
  const full = !!ws.length && Date.parse(ws[0].start) < end - 27 * day;
  const rows = ss.filter(
    (s) => s.exerciseId === id && Date.parse(s.date) < end,
  );
  const sample = rows.filter((s) => Date.parse(s.date) >= end - 28 * day);
  // Compare first and last work sets only at the same load and recorded effort.
  const drops: number[] = [];
  for (const w of recent) {
    const entries = w.exercises.filter((x) => x.id === id);
    if (entries.length !== 1) continue;
    const ex = entries[0];
    if (
      ex.template?.type !== "weight_reps" ||
      ex.setOrderKnown === false ||
      ex.supersetId !== null
    )
      continue;
    const work = ex.sets.filter(
      (s) => s.type === "normal" || s.type === "failure",
    );
    const a = work[0],
      b = work.at(-1);
    if (
      work.length < 2 ||
      !b ||
      a.type !== b.type ||
      !a.weightKg ||
      a.weightKg !== b.weightKg ||
      a.rpe === null ||
      a.rpe !== b.rpe ||
      !a.reps ||
      !b.reps
    )
      continue;
    drops.push(100 * (b.reps / a.reps - 1));
  }
  const trend = progressTrends(rows, new Date(end - 1).toISOString())[0];
  const total = muscles.reduce((n, x) => n + x[1], 0);
  return {
    end,
    buckets,
    full,
    missing,
    muscles,
    total,
    workouts: recent.length,
    days: buckets.filter(Boolean).length,
    repChange: drops.length >= 6 ? median(drops) : null,
    comparable: drops.length,
    strength: sample.length >= 4 ? median(sample.map((s) => s.score)) : null,
    n: sample.length,
    trend:
      sample.length &&
      trend?.samples.at(-1) &&
      Date.parse(trend.samples.at(-1)!.date) >= end - 28 * day
        ? trend.delta
        : null,
    effort: sample.filter((x) => x.rpe !== null).length,
  };
}
export function weekly(
  data: Dataset,
  ss: Session[],
  experiments: Experiment[],
  findings?: Finding[],
) {
  const last = data.workouts.at(-1)?.start;
  if (!last) return null;
  const end = Date.parse(last.slice(0, 10) + "T00:00:00Z") + day;
  const start = end - 7 * day;
  const count = (t: number) =>
    data.workouts.filter(
      (w) => Date.parse(w.start) >= t && Date.parse(w.start) < t + 7 * day,
    ).length;
  const accepted = experiments.reduce(
    (n, e) =>
      n +
      experimentResults(e, ss).accepted.filter(
        (x) => Date.parse(x.session.date) >= start,
      ).length,
    0,
  );
  const now = findings ?? analyze(data).findings;
  const before = analyze({
    ...data,
    workouts: data.workouts.filter((w) => Date.parse(w.start) < start),
  }).findings;
  const previous = new Set(
    before.filter((f) => level(f) >= 2).map((f) => f.id),
  );
  const newlySupported = now.filter(
    (f) => level(f) >= 2 && !previous.has(f.id),
  );
  const latest = ss.filter((s) => Date.parse(s.date) >= start);
  const pending = experiments.find(
    (e) => experimentResults(e, ss).accepted.length < e.sequence.length,
  );
  return {
    newlySupported,
    missing: latest.filter((s) => s.rpe === null).length,
    eligible: latest.length,
    next: pending
      ? pending.sequence[experimentResults(pending, ss).accepted.length]
      : null,
    count: count(start),
    previous:
      Date.parse(data.workouts[0].start) < start - 6 * day
        ? count(start - 7 * day)
        : null,
    accepted,
    last,
  };
}
