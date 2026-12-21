import {expect,it} from "vitest";
import {demoData,demoExperiment} from "../lib/demo";
import {analyze,experimentResults as run,typicalVariation} from "../lib/analytics";
import {experimentalLevel} from "../lib/decision";
import {simulatedExperimentSessions as sim} from "../lib/experiment-demo";
const e=demoExperiment;
it("demo matrix has three computed bench comparisons and a measured same-condition reference",()=>{
 const fs=analyze(demoData).findings.filter(f=>f.targetId==="bench"&&f.kind==="order");
 for(const id of ["incline","triceps","row"]){const f=fs.find(x=>x.factorId===id)!;expect(f.pairs.length).toBeGreaterThanOrEqual(6);expect(f.delta).not.toBeNull();}
 const v=typicalVariation(fs.find(f=>f.factorId==="incline")!);
 expect(v.count).toBeGreaterThanOrEqual(4);expect(v.value).not.toBeNull();
});
it("L4 requires completed comparable test with effort recorded; pilot remains L1",()=>{
 const r=run(e,sim(e,"difference",8));
 expect(experimentalLevel(e,r)).toBe(4);
 expect(experimentalLevel(e,run(e,sim(e,"equal",8)))).toBe(1);
 expect(experimentalLevel(e,run(e,sim(e,"difference",8).map(s=>({...s,rpe:null}))))).toBe(1);
 const pilot={...e,sequence:["A","B","A","B"] as ("A"|"B")[]};
 expect(experimentalLevel(pilot,run(pilot,sim(pilot,"difference",4)))).toBe(1);
});
it("L5 requires distinct, non-overlapping same-direction replication",()=>{
 const r=run(e,sim(e,"difference",8)),x={...e,id:"second",createdAt:new Date(Date.parse(e.createdAt)+60*86400000).toISOString()};
 const y=run(x,sim(x,"difference",8));
 expect(experimentalLevel(e,r,[{e:x,r:y}])).toBe(5);
 expect(experimentalLevel(e,r,[{e:x,r}])).toBe(4);
 expect(experimentalLevel(e,r,[{e:x,r:run(x,sim(x,"reverse",8))}])).toBe(4);
 const overlapping={...e,id:"overlap"};
 expect(experimentalLevel(e,r,[{e:overlapping,r:run(overlapping,sim(overlapping,"difference",8))}])).toBe(4);
});
