import {describe,it,expect} from "vitest";
import {analyze,directionAgreement,experimentResults,sessions,strictSubset} from "../lib/analytics";
import {rawDemoWorkouts,rawDemoTemplates,demoData,demoExperiment} from "../lib/demo";
import {simulatedExperimentSessions,SIMULATION_CASES} from "../lib/experiment-demo";
import {normalizeDataset} from "../lib/normalize";
import {fetchDataset} from "../lib/server/hevy";
import {questionTopic} from "../lib/coach";
describe("competition hardening",()=>{
 const exp={...demoExperiment,id:"rehearsal",createdAt:"2026-12-20T12:00:00Z"};
 it.each(SIMULATION_CASES)("runs the entire %s rehearsal through the real matching engine",scenario=>{
  const before=JSON.stringify(demoData);
  const old=experimentResults(demoExperiment,sessions(demoData));
  for(let n=0;n<=8;n++){
    const r=experimentResults(exp,simulatedExperimentSessions(exp,scenario,n));
    expect(r.accepted.length).toBe(n);
    if(n<8)expect(r.delta).toBeNull();
    if(n===8){
     expect(r.pairs.length).toBe(scenario==="unmatched"?0:4);
     if(scenario==="unmatched")expect(r.delta).toBeNull();
     else expect(r.delta).toBeCloseTo(scenario==="equal"?0:scenario==="reverse"?5:-5,8);
    }
  }
  expect(JSON.stringify(demoData)).toBe(before);
  expect(experimentResults(demoExperiment,sessions(demoData))).toEqual(old);
 });
 it("does not simulate unknown movements or invalid time",()=>{
  expect(simulatedExperimentSessions({...exp,targetId:"private-id"},"difference",8)).toEqual([]);
  expect(simulatedExperimentSessions({...exp,createdAt:"invalid"},"difference",8)).toEqual([]);
 });
 it("never counts the same recorded workout twice",()=>{
  const ss=simulatedExperimentSessions(exp,"difference",8);
  const r=experimentResults(exp,[...ss,...ss]);expect(r.accepted.length).toBe(8);expect(r.pairs.length).toBe(4);
  expect(new Set(r.accepted.map(o=>o.session.workoutId)).size).toBe(8);
 });
 it("excludes ambiguous first sets, related supersets and missing exercise ids",()=>{
  const w=structuredClone(rawDemoWorkouts[0]);
  const e=w.exercises[0];e.sets.push({...e.sets[1]});
  const d=normalizeDataset([w],rawDemoTemplates);
  expect(d.warnings.some(x=>x.includes("ambiguous set order"))).toBe(true);
  expect(sessions(d).some(s=>s.exerciseId===e.exercise_template_id)).toBe(false);
  expect(sessions(d).every(s=>!s.orderKnown)).toBe(true);
  const x=structuredClone(rawDemoWorkouts[0]);(x.exercises[0] as unknown as {superset_id:string}).superset_id="unknown";
  expect(sessions(normalizeDataset([x],rawDemoTemplates)).every(s=>!s.orderKnown)).toBe(true);
 });
 it("reports strict-subset median only with six logged RPE/exact-rep pairs",()=>{
  const f=analyze(demoData).findings.find(f=>f.id==="order:bench:triceps")!;
  expect(strictSubset(f.pairs).delta).not.toBeNull();
  expect(strictSubset(f.pairs.slice(0,5)).delta).toBeNull();
  expect(strictSubset(f.pairs.map(p=>({...p,exposed:{...p.exposed,rpe:null}}))).count).toBe(0);
  expect(directionAgreement(f.pairs,f.delta!)).toBeGreaterThanOrEqual(2/3);
  expect(directionAgreement(f.laterPairs,f.laterMedian!)).toBeGreaterThanOrEqual(2/3);
 });
 it("refuses pagination with duplicates despite unchanged count",async()=>{
  const raw=rawDemoWorkouts.slice(0,12);
  const mock=async(input:RequestInfo|URL)=>{const u=new URL(String(input));const page=Number(u.searchParams.get("page"));return Response.json(u.pathname.endsWith("/count")?{workout_count:12}:u.pathname.endsWith("/exercise_templates")?{page_count:1,exercise_templates:rawDemoTemplates}:{page_count:2,workouts:page===1?raw.slice(0,10):[raw[0],raw[11]]})};
  await expect(fetchDataset("access",mock)).rejects.toMatchObject({code:"history_changed_retry"});
 });
 it("routes Polish frequency question",()=>expect(questionTopic("Jak często trenuję?")).toBe("frequency"));
});
it("long synthetic history returns deterministic finite findings and unique pairs",()=>{
 const data=normalizeDataset(Array.from({length:1400},(_,i)=>{
 const w=structuredClone(rawDemoWorkouts[(i%56)*3]);
 const start=Date.UTC(2017,0,1)+i*72*3600000;
 return {...w,id:"synthetic-long-"+i,start_time:new Date(start).toISOString(),end_time:new Date(start+3600000).toISOString(),updated_at:new Date(start+3600000).toISOString()};
 }),rawDemoTemplates,true);
 const a=analyze(data);
 expect(a.sessions.length).toBe(4200);
 expect(a.findings.length).toBeGreaterThan(0);
 for(const f of a.findings){expect(f.delta===null||Number.isFinite(f.delta)).toBe(true);const ids=f.pairs.flatMap(p=>[p.control.workoutId,p.exposed.workoutId]);expect(new Set(ids).size).toBe(ids.length);}
 expect(analyze(data).findings.map(f=>[f.id,f.delta,f.pairs.length])).toEqual(a.findings.map(f=>[f.id,f.delta,f.pairs.length]));
});
