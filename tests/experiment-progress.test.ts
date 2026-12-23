import { expect, it } from "vitest";
import { demoData, demoExperiment as experiment } from "../lib/demo";
import { simulatedExperimentSessions } from "../lib/experiment-demo";
import { appliedRules, evaluateExperiments, reviewExperiments } from "../lib/experiment-progress";

const rehearsal = { [experiment.id]: { scenario: "difference", count: 8 } } as const;

it("discards rehearsal results and local decisions for a connected dataset", () => {
  const account = { ...demoData, synthetic: false };
  const evaluated = evaluateExperiments([experiment], [], account, rehearsal);
  const [row] = reviewExperiments(evaluated, {
    [experiment.id]: { choice: "apply", snapshot: "demo" },
  });
  expect(row.rehearsal).toBeUndefined();
  expect(row.r.accepted).toHaveLength(0);
  expect(row.e.decision).toBeUndefined();
});

it("reuses matched pairs when applying a decision and drops stale rules", () => {
  const evaluated = evaluateExperiments([experiment], [], demoData, rehearsal);
  const [preview] = reviewExperiments(evaluated, {});
  const decisions = {
    [experiment.id]: { choice: "apply", snapshot: preview.assessment.snapshot },
  } as const;
  const reviewed = reviewExperiments(evaluated, decisions);
  expect(reviewed[0].r).toBe(preview.r);
  expect(appliedRules(reviewed)).toEqual([
    { id: experiment.id, order: "Bench Press → Triceps Pushdown", effect: "-5.0%" },
  ]);
  const changed = evaluateExperiments([experiment], [], demoData, {
    [experiment.id]: { scenario: "reverse", count: 8 },
  });
  expect(appliedRules(reviewExperiments(changed, decisions))).toEqual([]);
});

it("retains the saved account decision over a conflicting sandbox decision", () => {
  const data = { ...demoData, synthetic: false };
  const sessions = simulatedExperimentSessions(experiment, "reverse", 8);
  const [initial] = reviewExperiments(evaluateExperiments([experiment], sessions, data, {}), {});
  const snapshot = initial.assessment.snapshot;
  const saved = { ...experiment, decision: { choice: "apply" as const, snapshot } };
  const results = evaluateExperiments([saved], sessions, data, rehearsal);
  const reviewed = reviewExperiments(results, { [saved.id]: { choice: "dismiss", snapshot } });
  expect(appliedRules(reviewed)[0].order).toBe("Triceps Pushdown → Bench Press");
});
