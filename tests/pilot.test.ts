import {expect,it} from "vitest";
import {demoExperiment,demoData} from "../lib/demo";
import {simulatedExperimentSessions as sim} from "../lib/experiment-demo";
import {experimentResults as run, analyze, typicalVariation} from "../lib/analytics";
import {decide,verdict} from "../lib/decision";
import type {Experiment} from "../lib/types";
const pilot:Experiment={...demoExperiment,sequence:["A","B","A","B"]};
for(const [scenario,want] of [["difference",-5],["reverse",5],["equal",0],["unmatched",null]] as const){
 it("four-session pilot "+scenario,()=>{
  expect(run(pilot,sim(pilot,scenario,3)).pilotDelta).toBeNull();
  const r=run(pilot,sim(pilot,scenario,4));
  if(want===null)expect(r.pilotDelta).toBeNull();else expect(r.pilotDelta).toBeCloseTo(want);
  expect(r.delta).toBeNull();expect(verdict(pilot,r).prefer).toBeNull();
  expect(()=>decide(pilot,r,"apply","")).toThrow();
 });
}
it("pilot requires recorded RPE on both sides",()=>{
 const r=run(pilot,sim(pilot,"difference",4).map(s=>({...s,rpe:null})));
 expect(r.pairs).toHaveLength(2);expect(r.pilotDelta).toBeNull();
});
it("pilot extension cannot count pre-extension workouts in new steps",()=>{
 const r=run(pilot,sim(pilot,"difference",4));
 const at=new Date(Date.parse(pilot.createdAt)+16*86400000).toISOString();
 const ext=decide(pilot,r,"extend",at);
 expect(ext.extensionFrom).toBe(4);expect(ext.sequence).toHaveLength(8);
 const full=run(ext,sim(ext,"difference",8));
 expect(full.accepted.length).toBeLessThan(8);
 expect(full.delta).toBeNull();
 const prospective=sim(ext,"difference",8).map(s=>Date.parse(s.date)>Date.parse(pilot.createdAt)+12*86400000?{...s,date:new Date(Date.parse(s.date)+6*86400000).toISOString()}:s);
 expect(run(ext,prospective).delta).toBeCloseTo(-5);
});
it("variation is descriptive, deterministic and not generated for sparse records",()=>{
 const f=analyze(demoData).findings.find(f=>f.pairs.length>=8)!;
 expect(typicalVariation(f)).toEqual(typicalVariation({...f,pairs:[...f.pairs].reverse()}));
 expect(typicalVariation({...f,pairs:f.pairs.slice(0,3)}).value).toBeNull();
});
