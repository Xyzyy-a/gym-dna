import {describe,it,expect} from "vitest";
import {historyBridge} from "../lib/history-bridge";
import {analyze,sessions} from "../lib/analytics";
import {returnDemoData,plateauDemoData} from "../lib/demo";
import {progressTrends,coachReport} from "../lib/coach";
import type {Session} from "../lib/types";
const base=sessions(returnDemoData).filter(s=>s.exerciseId==="bench");
const day=86400000;
describe("historical reference on sparse records",()=>{
 it("finds old, same-template records before a recent logging gap without using the other resumed session",()=>{
  const r=historyBridge(base,"bench")!;
  expect(r.gapDays).toBe(91);expect(r.phaseCount).toBe(2);expect(r.kind).toBe("exact");
  expect(r.reference.map(s=>s.workoutId)).toEqual(base.slice(0,4).map(s=>s.workoutId));
  expect(r.olderCount).toBe(4);expect(r.difference).toBeCloseTo(100*(85/95-1),5);
 });
 it("does not produce a percentage when one historical session is available",()=>{
  const r=historyBridge([base[0],base[5]],"bench")!;
  expect(r.reference).toHaveLength(1);expect(r.difference).toBeNull();expect(r.median).toBeNull();
 });
 it("first record establishes a reference-free baseline",()=>{const r=historyBridge([base[0]],"bench")!;expect(r.kind).toBe("first");expect(r.reference).toEqual([]);expect(r.difference).toBeNull();});
 it("never mixes distinct exercises and ignores later workouts in a selected-session audit",()=>{
  const other={...base[0],exerciseId:"other",workoutId:"other"};const r=historyBridge([...base,other],"bench",base[2].workoutId)!;
  expect(r.reference.map(s=>s.workoutId)).toEqual(base.slice(0,2).map(s=>s.workoutId));expect(r.gapDays).toBeNull();expect(historyBridge([other],"bench")).toBeNull();
 });
 it("labels close context and missing effort; does not mix known and unknown RPE",()=>{
  const near=base.map((s,i)=>i<4?{...s,reps:6,rpe:9}:s);
  expect(historyBridge(near,"bench")!.kind).toBe("near");
  const missing=base.map(s=>({...s,rpe:null}));expect(historyBridge(missing,"bench")!.missingRpe).toBe(true);
  const mismatch=base.map((s,i)=>i<4?{...s,rpe:null}:s);const r=historyBridge(mismatch,"bench")!;expect(r.kind).toBe("context_changed");expect(r.difference).toBeNull();
 });
 it("shows raw records when order, supersets, or exercise composition are incompatible",()=>{
  for(const changed of [{workoutSignature:"different"},{superset:true},{orderKnown:false},{setType:"failure" as const}]){
   const r=historyBridge(base.map((s,i)=>i<4?{...s,...changed}:s),"bench")!;
   expect(r.kind).toBe("context_changed");expect(r.difference).toBeNull();
  }
 });
 it("deduplicates, rejects invalid dates and scores and is deterministic under input reorder",()=>{
  const rows=[...base,base[0],{...base[0],workoutId:"bad",score:NaN},{...base[0],workoutId:"bad-date",date:"invalid"}];
  expect(historyBridge(rows,"bench")).toEqual(historyBridge([...rows].reverse(),"bench"));
  expect(historyBridge(rows,"bench")!.reference).toHaveLength(4);
 });
 it("does not label the return case as stagnation or cause",()=>{
  const a=analyze(returnDemoData),r=coachReport(returnDemoData,a,[],"strength");
  expect(r.trends.every(t=>t.delta===null)).toBe(true);
  expect(r.recommendations.find(x=>x.id==="progress:bench")?.evidence).toContain("Historical reference:");
  expect(a.findings.every(x=>x.delta===null)).toBe(true);
 });
 it("allows a newly sufficient contiguous phase after an older gap, without mixing phases",()=>{
  const old=sessions(plateauDemoData).filter(s=>s.exerciseId==="bench")[0];
  const recent:Session[]=Array.from({length:9},(_,i)=>({...old,workoutId:"new-"+i,date:new Date(Date.parse(old.date)+(31+i*4)*day).toISOString(),score:100}));
  const r=progressTrends([old,...recent],recent.at(-1)!.date)[0];
  expect(r.state).toBe("Possible plateau");expect(r.samples.map(s=>s.workoutId)).not.toContain(old.workoutId);
 });
});
