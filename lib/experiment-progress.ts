import { experimentResults, percent } from "./analytics";
import { verdict } from "./decision";
import { simulatedExperimentSessions, type SimulationCase } from "./experiment-demo";
import type { Dataset, Experiment, Session } from "./types";

export type Rehearsals = Record<string, { scenario: SimulationCase; count: number }>;
type Decisions = Record<string, Experiment["decision"]>;

export function evaluateExperiments(
  experiments: Experiment[],
  sessions: Session[],
  data: Dataset,
  rehearsals: Rehearsals,
) {
  const titles = new Map(data.templates.map(({ id, title }) => [id, title]));
  return experiments.map(e => {
    // Simulation state may still be present during an account transition.
    const rehearsal = data.synthetic ? rehearsals[e.id] : undefined;
    const source = rehearsal
      ? simulatedExperimentSessions(e, rehearsal.scenario, rehearsal.count)
      : sessions;
    return {
      e,
      r: experimentResults(e, source),
      rehearsal,
      synthetic: data.synthetic,
      target: titles.get(e.targetId) ?? e.targetId,
      factor: titles.get(e.factorId) ?? e.factorId,
    };
  });
}

export function reviewExperiments(
  evaluated: ReturnType<typeof evaluateExperiments>,
  decisions: Decisions,
) {
  return evaluated.map(row => {
    const e = row.synthetic ? { ...row.e, decision: decisions[row.e.id] } : row.e;
    return { ...row, e, assessment: verdict(e, row.r) };
  });
}

export type ReviewedExperiment = ReturnType<typeof reviewExperiments>[number];

export function appliedRules(progress: ReviewedExperiment[]) {
  return progress.flatMap(({ e, r, assessment, target, factor }) => {
    if (assessment.choice !== "apply" || !assessment.prefer) return [];
    const order = assessment.prefer === "A" ? [target, factor] : [factor, target];
    return [{ id: e.id, order: order.join(" → "), effect: percent(r.delta) }];
  });
}
