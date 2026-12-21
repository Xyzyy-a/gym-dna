import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex } from "@noble/hashes/utils";
import { directionAgreement, experimentResults } from "./analytics";
import type { Experiment } from "./types";
type Result = ReturnType<typeof experimentResults>;
export type Action = "extend" | "apply" | "dismiss" | "reset";
export function verdict(e: Experiment, r: Result) {
  const done = r.accepted.length === e.sequence.length;
  const delta = r.delta;
  const consistent =
    delta !== null &&
    Math.abs(delta) >= 2 &&
    directionAgreement(r.pairs, delta) >= 0.75;
  const prefer = consistent ? (delta! > 0 ? "B" : "A") : null;
  const snapshot = bytesToHex(
    sha256(
      JSON.stringify([
        e.id,
        e.sequence,
        r.pairs.map((p) =>
          [p.control, p.exposed].map((s) => [
            s.workoutId,
            s.date,
            s.weight,
            s.reps,
            s.rpe,
            s.setType,
            s.workoutSignature,
            s.before,
            s.previousHours,
            s.priorSets,
            s.otherSetCounts,
          ]),
        ),
      ]),
    ),
  );
  const choice = e.decision?.snapshot === snapshot ? e.decision.choice : null;
  return {
    done,
    prefer,
    snapshot,
    choice,
    canExtend:
      done && !e.extensionAt && ((e.sequence.length === 8 && r.pairs.length === 3) || (e.sequence.length === 4 && r.pilotDelta !== null)),
  };
}
export function decide(
  e: Experiment,
  r: Result,
  action: Action,
  now: string,
): Experiment {
  const v = verdict(e, r);
  if (action === "reset") return { ...e, decision: undefined };
  if (action === "extend" && v.canExtend)
    return {
      ...e,
      decision: undefined,
      extensionAt: now,
      extensionFrom: e.sequence.length,
      sequence: e.sequence.length === 4 ? [...e.sequence, "B", "A", "B", "A"] : [...e.sequence, "A", "B"],
    };
  if ((action === "apply" && v.prefer) || (action === "dismiss" && v.done))
    return { ...e, decision: { choice: action, snapshot: v.snapshot } };
  throw new RangeError("Invalid decision");
}
