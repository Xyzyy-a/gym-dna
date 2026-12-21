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

/** L4: completed, direction-consistent prospective experiment with recorded effort.
 * L5: same direction repeated in a distinct experiment with non-overlapping accepted sessions.
 * Neither is a probability or causal proof. Historical findings keep their own L1–L3 label.
 */
export function experimentalLevel(e:Experiment,r:Result,others:readonly {e:Experiment;r:Result}[]=[]):1|4|5{
 const qualifies=(x:Experiment,y:Result)=>{
  const v=verdict(x,y);
  return x.sequence.length>=8&&v.done&&v.prefer!==null&&y.pairs.length>=4&&y.pairs.every(p=>p.control.rpe!==null&&p.exposed.rpe!==null);
 };
 if(!qualifies(e,r))return 1;
 const ids=new Set(r.accepted.map(o=>o.session.workoutId));
 const dates=r.accepted.map(o=>Date.parse(o.session.date));
 const first=Math.min(...dates),last=Math.max(...dates);
 const repeated=others.some(({e:x,r:y})=>{
  if(x.id===e.id||x.targetId!==e.targetId||x.factorId!==e.factorId||!qualifies(x,y)||verdict(x,y).prefer!==verdict(e,r).prefer||!y.accepted.every(o=>!ids.has(o.session.workoutId)))return false;
  const times=y.accepted.map(o=>Date.parse(o.session.date));
  return Math.max(...times)<first||Math.min(...times)>last;
 });
 return repeated?5:4;
}
