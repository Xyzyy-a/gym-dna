import { it, expect } from "vitest";
import { demoData, stableDemoData, demoExperiment } from "../lib/demo";
import {
  sessions,
  experimentResults,
  analyze,
  mismatch,
  matchPairs,
} from "../lib/analytics";
import { featured, contradicts, sameLoad } from "../lib/review";
import { simulatedExperimentSessions } from "../lib/experiment-demo";
const bench = sessions(stableDemoData).filter((s) => s.exerciseId === "bench");
const history = bench.slice(-6);
it("reports actual repetitions on stable loads even without RPE", () => {
  const r = sameLoad(
    [...history.slice(0, -1), { ...history[5], reps: 7 }],
    "bench",
  )!;
  expect(r.change).toBe(2);
  expect(r.previous.length).toBe(5);
  expect(r.latest.rpe).toBeNull();
});
it("requires three distinct earlier comparable sessions", () => {
  expect(sameLoad([], "bench")).toBeNull();
  expect(
    sameLoad([...history.slice(-3), ...history.slice(-3)], "bench")?.change,
  ).toBeNull();
  expect(sameLoad(history.slice(-4), "bench")?.change).toBe(0);
});
it.each([
  { reps: 11 },
  { weight: 8 },
  { position: 3 },
  { before: ["x"] },
  { rpe: 7 },
  { setType: "failure" as const },
  { superset: true },
  { orderKnown: false },
  { date: "2020-01-03T00:00:00Z" },
])("does not compare a changed context %o", (patch) => {
  const rows = history.map((s, i) => (i === 5 ? s : { ...s, ...patch }));
  expect(sameLoad(rows, "bench")?.previous).toHaveLength(0);
});
it("selection remains anchored to the latest eligible session rather than the best past block", () => {
  const r = sameLoad(
    [...history.slice(0, -1), { ...history[5], weight: 90 }].reverse(),
    "bench",
  )!;
  expect(r.latest.weight).toBe(90);
  expect(r.baseline).toBeNull();
});
it("identifies mismatch without using any performance effect to choose pairs", () => {
  const s = simulatedExperimentSessions(demoExperiment, "unmatched", 8);
  const r = experimentResults(demoExperiment, s);
  expect(r.unmatched).toHaveLength(8);
  expect(
    r.unmatched.every((x) => x.reason === "Reps differ by more than one"),
  ).toBe(true);
  expect(
    experimentResults(
      demoExperiment,
      simulatedExperimentSessions(demoExperiment, "equal", 8),
    ).unmatched,
  ).toHaveLength(0);
});
it("does not match reversed order of third-party prior exercises", () => {
  const p = analyze(demoData).findings[0].pairs[0];
  const a = { ...p.exposed, before: ["a", "b", "factor"] },
    b = { ...p.control, before: ["b", "a"] };
  expect(mismatch(a, b, "order", "factor")).toMatch(/order/);
  expect(matchPairs([a], [b], "order", "factor")).toHaveLength(0);
});
it("selects repeated evidence over larger exploratory comparison and flags conflicting matched subset", () => {
  const f = analyze(demoData).findings.find(
    (f) => f.id === "order:bench:incline",
  )!;
  const conflicting = { ...f, pairs: f.pairs.map((p) => ({ ...p, delta: 5 })) };
  expect(contradicts(conflicting)).toBe(true);
  expect(featured([conflicting, f])).toBe(f);
  expect(featured([{ ...f, status: "Exploratory" }, f])).toBe(f);
});
