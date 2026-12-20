import {describe,it,expect} from "vitest";
import {analyze,sessions,experimentResults} from "../lib/analytics";
import {coachReport,progressTrends,questionTopic,questionTarget,recommendationsFor} from "../lib/coach";
import {demoData,demoExperiment,plateauDemoData,stableDemoData,rawDemoTemplates,rawDemoWorkouts} from "../lib/demo";
import {normalizeDataset} from "../lib/normalize";
import type {Dataset,Session} from "../lib/types";
const base=sessions(plateauDemoData).filter(s=>s.exerciseId==="bench");
const asOf=base.at(-1)!.date;
const trend=(ss:Session[],anchor:string|null=asOf)=>progressTrends(ss,anchor)[0];
const report=(d:Dataset=plateauDemoData)=>coachReport(d,analyze(d),[],"strength");
const score=(xs:Session[],fn:(i:number)=>number)=>xs.map((s,i)=>({...s,score:fn(i)}));
describe("progress audit",()=>{
 it("finds plateau, progress and declining output in a synthetic case",()=>{
  const r=report();expect(r.trends.find(t=>t.id==="bench")?.state).toBe("Possible plateau");expect(r.trends.find(t=>t.id==="incline")?.state).toBe("Lower logged output");expect(r.trends.find(t=>t.id==="triceps")?.state).toBe("Progressing");
 });
 it("requires eight sets over at least 28 days",()=>{expect(trend(base.slice(-7)).state).toBe("Insufficient comparable data");expect(trend(base.slice(-8)).state).toBe("Insufficient comparable data");});
 it("does not compare different rep schemes",()=>{const t=trend(base.map((s,i)=>({...s,reps:3+i%6})));expect(t.delta).toBeNull();});
 it("does not compare different effort groups",()=>{const t=trend(base.map((s,i)=>({...s,rpe:6+i%5})));expect(t.delta).toBeNull();});
 it("labels missing effort rather than imputing it",()=>{const t=trend(base.map(s=>({...s,rpe:null})));expect(t.state).toBe("Possible plateau");expect(t.effortMissing).toBe(true);});
 it("does not confuse changed exercise composition with progress",()=>{const t=trend(base.map((s,i)=>({...s,workoutSignature:"context-"+i%4,score:100+i})));expect(t.delta).toBeNull();});
 it("does not compare changing order or set types",()=>{const t=trend(base.map((s,i)=>({...s,position:i%4,score:100+i})));expect(t.delta).toBeNull();});
 it("excludes ambiguous order and supersets",()=>{expect(trend(base.map(s=>({...s,orderKnown:false}))).delta).toBeNull();expect(trend(base.map(s=>({...s,superset:true}))).delta).toBeNull();});
 it("rejects duplicated workouts as additional observations",()=>{expect(trend(Array.from({length:15},()=>base[0])).delta).toBeNull();});
 it("does not call stale exercise history a current plateau",()=>{expect(trend(base,new Date(Date.parse(asOf)+25*86400000).toISOString()).state).toBe("No recent comparable sessions");});
 it("rejects future dates and large gaps",()=>{expect(trend(base.slice(0,4).concat(base.slice(-4))).delta).toBeNull();expect(trend(base,"2025-01-01T00:00:00Z").delta).toBeNull();});
 it("does not call a U-shaped trajectory a plateau",()=>{expect(trend(score(base,i=>i>=4&&i<20?120:100)).state).toBe("Mixed trend");});
 it("does not label noisy end windows as improvement",()=>{expect(trend(score(base,i=>i%2===0?90:120)).state).toBe("Mixed trend");});
 it("median resists one isolated outlier",()=>{expect(trend(score(base,i=>i===23?102:100)).state).toBe("Possible plateau");});
 it("is deterministic and uses disjoint evidence groups even if input order changes",()=>{const a=trend(base),b=trend([...base].reverse());expect(a).toEqual(b);expect(new Set([...a.early,...a.recent].map(s=>s.workoutId)).size).toBe(8);});
 it("handles all invalid/zero and empty data",()=>{expect(progressTrends([],null)).toEqual([]);expect(progressTrends(base.map(s=>({...s,score:NaN})),asOf)).toEqual([]);expect(progressTrends(base.map(s=>({...s,score:0})),asOf)).toEqual([]);});
});
describe("recommendations",()=>{
 it("suggests only actually logged same-muscle alternatives and never compares weights across exercises",()=>{const r=report();const alt=r.recommendations.find(r=>r.id==="alternatives:bench")!;expect(alt.alternatives).toEqual(["Incline Dumbbell Press"]);expect(alt.action).toContain("do not compare weights");expect(r.recommendations.some(x=>x.id==="alternatives:triceps")).toBe(false);});
 it("does not fabricate alternatives when no same-muscle movement exists",()=>{const data={...plateauDemoData,templates:plateauDemoData.templates.filter(t=>t.id==="bench"),workouts:plateauDemoData.workouts.map(w=>({...w,exercises:w.exercises.filter(x=>x.id==="bench")}))};const r=report(data).recommendations.find(x=>x.id==="alternatives:bench")!;expect(r.alternatives).toEqual([]);expect(r.action).toContain("No replacement");});
 it("does not recommend an order effect from a fixed order",()=>{expect(report(stableDemoData).recommendations.filter(r=>r.topic==="order")).toEqual([]);});
 it("links repeated order association to a hypothesis and exact finding",()=>{const r=report(demoData);const f=r.recommendations.find(x=>x.topic==="order"&&x.targetId==="bench")!;expect(f.findingId).toBeTruthy();expect(f.factorId).toBeTruthy();expect(f.limitation).toContain("not causal");expect(f.level).toBe("test");});
 it("does not claim a result for an incomplete experiment",()=>{const r=coachReport(demoData,analyze(demoData),[demoExperiment],"strength");expect(r.recommendations.find(x=>x.topic==="experiments")?.action).toContain("No result");});
 it("evaluates a completed experiment, including near-zero result, without claiming causality",()=>{
  const e={...demoExperiment,createdAt:"2026-01-01T00:00:00Z"};
  const relevant=Array.from({length:8},(_,i)=>({...base[i],workoutId:"experiment-"+i,score:100,before:e.sequence[i]==="B"?["triceps"]:[],after:e.sequence[i]==="A"?["triceps"]:[],priorSets:e.sequence[i]==="B"?3:0,otherSetCounts:e.sequence[i]==="B"?{triceps:3}:{},previousHours:72,workoutSignature:"bench|triceps"} as Session));
  const result=experimentResults(e,relevant);expect(result.accepted).toHaveLength(8);expect(result.pairs).toHaveLength(4);expect(result.delta).toBe(0);
  const a={...analyze(plateauDemoData),sessions:relevant};
  const r=coachReport(plateauDemoData,a,[e],"strength").recommendations.find(x=>x.topic==="experiments")!;
  expect(r.action).toContain("neither order");expect(r.evidence).toContain("0.0%");
 });
 it("counts rep-only work and excludes duplicate sets and unknown exercise types",()=>{
 const d=structuredClone(plateauDemoData);const w=d.workouts[5],ex=w.exercises[0];ex.sets.push({...ex.sets[1]});const reps=w.exercises[1];reps.template={...reps.template!,type:"reps_only"};reps.sets=reps.sets.map(s=>({...s,weightKg:null}));const unknown=w.exercises[2];unknown.template={...unknown.template!,type:"duration"};const r=report(d);expect(r.counts.excludedSets).toBeGreaterThanOrEqual(5);expect(r.muscles.some(m=>m.muscle==="chest")).toBe(true);
 });
 it("counts only logged primary muscle sets and dates, ignores warmups",()=>{const r=report();expect(r.counts.completeWindow).toBe(true);expect(r.muscles.find(m=>m.muscle==="chest")?.recentSets).toBeGreaterThan(0);expect(r.muscles.find(m=>m.muscle==="chest")?.recentDays).toBeLessThan(r.muscles.find(m=>m.muscle==="chest")!.recentSets);});
 it("does not label incomplete history a workload change",()=>{const d=normalizeDataset(rawDemoWorkouts.slice(0,6),rawDemoTemplates,true);const r=report(d);expect(r.counts.completeWindow).toBe(false);expect(r.recommendations.filter(x=>["volume","frequency"].includes(x.topic))).toHaveLength(0);});
 it("handles missing templates, invalid sets, unknown muscles",()=>{const d=structuredClone(plateauDemoData);d.workouts[5].exercises[0].template=null;const r=report(d);expect(r.counts.excludedSets).toBeGreaterThan(0);});
 it("reports reduction in logged workload and training days but not optimal volume",()=>{const d=structuredClone(plateauDemoData);const anchor=Date.parse(d.workouts.at(-1)!.start.slice(0,10)+"T00:00:00Z");d.workouts=d.workouts.filter((w,i)=>Date.parse(w.start)<anchor-28*86400000||i%4===0||w.id===d.workouts.at(-1)!.id);const r=report(d);expect(r.recommendations.some(x=>x.topic==="volume")).toBe(true);expect(r.recommendations.some(x=>x.topic==="frequency")).toBe(true);});
 it("empty dataset has no invented suggestions",()=>{const r=report({...plateauDemoData,workouts:[]});expect(r.recommendations).toEqual([]);expect(r.asOf).toBeNull();});
 it("filters by exercise and topic, recognizes Polish and English, rejects unrelated questions",()=>{const r=report();expect(questionTopic("czy progres stanął?")).toBe("progress");expect(questionTopic("Should I swap my exercise?")).toBe("alternatives");expect(questionTopic("Jaka objętość?")).toBe("volume");expect(questionTopic("What is my train ticket?")).toBeNull();expect(questionTarget("why is Bench Press stagnant",r)).toBe("bench");expect(recommendationsFor(r,"progress","bench","strength").map(x=>x.targetId)).toEqual(["bench"]);});
});
