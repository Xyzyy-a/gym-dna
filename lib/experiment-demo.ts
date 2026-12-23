import {normalizeDataset} from "./normalize";
import {sessions} from "./analytics";
import {rawDemoTemplates} from "./demo";
import type {Experiment,Session} from "./types";
export const SIMULATION_CASES=["difference","equal","reverse","unmatched"] as const;
export type SimulationCase=typeof SIMULATION_CASES[number];
/** Synthetic rehearsal only. Never accepts real workout history, never writes to Hevy. */
export function simulatedExperimentSessions(exp:Experiment,scenario:SimulationCase,count:number):Session[]{
 const target=rawDemoTemplates.find(t=>t.id===exp.targetId),factor=rawDemoTemplates.find(t=>t.id===exp.factorId);
 if(!target||!factor||target.id===factor.id||!SIMULATION_CASES.includes(scenario)||!Number.isFinite(Date.parse(exp.createdAt))||!Number.isInteger(count)||count<0)return [];
 const date=Date.parse(exp.createdAt),hour=3600000,limit=Math.min(count,exp.sequence.length);
 // Seed the previous-logged-session gap; the seed is before experiment creation.
 const raw=Array.from({length:limit+1},(_,i)=>{
  const variant=i===0?"A":exp.sequence[i-1],isB=variant==="B";
  const start=i===0?date-hour:date+i*72*hour;
  // Two different pair effects with the same median. Keep equal and incompatible controls unchanged.
  const shift=exp.sequence.length===4?(i===2?4:6):5;
  const weight=scenario==="difference"&&isB?100-shift:scenario==="reverse"&&isB?100+shift:100;
  const reps=scenario==="unmatched"&&isB?9:5;
  const order=variant==="A"?[target,factor]:[factor,target];
  return {id:`synthetic-rehearsal-${exp.id}-${i}`,title:"Synthetic experiment rehearsal",start_time:new Date(start).toISOString(),end_time:new Date(start+hour).toISOString(),exercises:order.map((e,index)=>({exercise_template_id:e.id,title:e.title,index,superset_id:null,sets:[{index:0,type:"warmup",weight_kg:50,reps:8,rpe:null},{index:1,type:"normal",weight_kg:e.id===target.id?weight:30,reps:e.id===target.id?reps:8,rpe:8}]}))};
 });
 return sessions(normalizeDataset(raw,rawDemoTemplates,true));
}
