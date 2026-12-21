import { expect, it } from "vitest";
import { demoExperiment as e } from "../lib/demo";
import { simulatedExperimentSessions as sim } from "../lib/experiment-demo";
import { experimentResults as run } from "../lib/analytics";
import { decide, verdict } from "../lib/decision";
for (const [kind, want] of [
  ["equal", null],
  ["difference", "A"],
  ["reverse", "B"],
  ["unmatched", null],
] as const) {
  it("decision " + kind, () => {
    const r = run(e, sim(e, kind, 8));
    expect(verdict(e, r).prefer).toBe(want);
    if (!want) expect(() => decide(e, r, "apply", "")).toThrow();
    else {
      const saved = decide(e, r, "apply", "");
      expect(verdict(saved, r).choice).toBe("apply");
      expect(verdict(saved, run(e, sim(e, "equal", 8))).choice).toBeNull();
    }
  });
}
it("extends once, prospectively, and waits for both variants", () => {
  const ss = sim(e, "difference", 8).filter((s) => s.exerciseId === e.targetId);
  const last = ss.at(-1)!;
  ss[ss.length - 1] = { ...last, reps: 9 };
  const at = (d: number) =>
    new Date(Date.parse(last.date) + d * 86400000).toISOString();
  const ext = decide(e, run(e, ss), "extend", at(2));
  ss.push({ ...ss.at(-2)!, workoutId: "past", date: at(1) });
  expect(run(ext, ss).accepted).toHaveLength(8);
  ss.push({ ...ss.at(-3)!, workoutId: "newA", date: at(3) });
  expect(run(ext, ss).accepted).toHaveLength(9);
  expect(run(ext, ss).delta).toBeNull();
  ss.push({ ...last, workoutId: "newB", date: at(6) });
  const r = run(ext, ss);
  expect(r.pairs).toHaveLength(4);
  expect(r.delta).toBeCloseTo(-5);
  expect(() => decide(ext, r, "extend", at(10))).toThrow();
});
import { coachReport, recommendationsFor } from "../lib/coach";
import { demoData } from "../lib/demo";
import { analyze } from "../lib/analytics";
it("prioritizes an applied rule without asking to repeat that comparison", () => {
  const ss = sim(e, "difference", 8);
  const saved = decide(e, run(e, ss), "apply", "");
  const report = coachReport(
    demoData,
    { ...analyze(demoData), sessions: ss },
    [saved],
    "strength",
  );
  expect(recommendationsFor(report, "overview", null, "strength")[0].id).toBe(
    "rule:" + e.id,
  );
  expect(
    report.recommendations.find((r) => r.id === "order:order:bench:triceps"),
  ).toBeUndefined();
});
it("does not persist workout identifiers or measurements with a rule", () => {
  const r = run(e, sim(e, "difference", 8));
  const saved = decide(e, r, "apply", "");
  expect(saved.decision?.snapshot).toMatch(/^[a-f0-9]{64}$/);
  expect(JSON.stringify(saved.decision)).not.toContain(
    r.pairs[0].control.workoutId,
  );
});
