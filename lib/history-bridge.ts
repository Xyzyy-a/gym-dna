import {median} from "./analytics";
import type {Session} from "./types";
const DAY=86400000;
export const LOG_GAP_DAYS=21;
const time=(s:Session)=>Date.parse(s.date);
const age=(a:Session,b:Session)=>(time(a)-time(b))/DAY;
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
export type ReferenceKind="exact"|"near"|"context_changed"|"first";
export type HistoryBridge={current:Session;reference:Session[];kind:ReferenceKind;median:number|null;difference:number|null;gapDays:number|null;phaseCount:number;olderCount:number;oldestDays:number|null;missingRpe:boolean};
const valid=(s:Session)=>Number.isFinite(time(s))&&Number.isFinite(s.score)&&s.score>0&&Number.isFinite(s.weight)&&s.weight>0&&Number.isInteger(s.reps)&&s.reps>=3&&s.reps<=10;
const context=(a:Session,b:Session)=>a.exerciseId===b.exerciseId&&a.orderKnown&&b.orderKnown&&!a.superset&&!b.superset&&a.setType===b.setType&&a.workoutSignature===b.workoutSignature&&a.position===b.position&&same(a.before,b.before)&&a.before.every(id=>a.otherSetCounts[id]===b.otherSetCounts[id]);
const effort=(a:Session,b:Session,allow:number)=>(a.rpe===null&&b.rpe===null)||(a.rpe!==null&&b.rpe!==null&&Math.abs(a.rpe-b.rpe)<=allow);
export function historyBridge(rows:Session[],exerciseId:string,workoutId?:string):HistoryBridge|null{
 // Stable order, reject duplicate IDs as extra evidence and never use future sessions.
 const sorted=rows.filter(s=>s.exerciseId===exerciseId&&valid(s)).sort((a,b)=>time(a)-time(b)||a.workoutId.localeCompare(b.workoutId)||JSON.stringify(a).localeCompare(JSON.stringify(b)));
 const unique=[...new Map(sorted.map(s=>[s.workoutId,s])).values()].sort((a,b)=>time(a)-time(b)||a.workoutId.localeCompare(b.workoutId));
 const current=workoutId?unique.find(s=>s.workoutId===workoutId):unique.at(-1);
 if(!current)return null;
 const prior=unique.filter(s=>time(s)<time(current)&&s.workoutId!==current.workoutId);
 const timeline=[...prior,current];
 let split=-1,gapDays:number|null=null;
 for(let i=timeline.length-1;i>0;i--){
  const gap=age(timeline[i],timeline[i-1]);
  if(gap>=LOG_GAP_DAYS){if(age(current,timeline[i])<=42&&timeline.length-i<=6){split=i;gapDays=Math.round(gap);}break;}
 }
 const phaseCount=split>=0?timeline.length-split:0;
 const pool=split>=0?timeline.slice(0,split):prior;
 const exact=pool.filter(s=>context(current,s)&&current.reps===s.reps&&effort(current,s,0));
 const near=pool.filter(s=>context(current,s)&&Math.abs(current.reps-s.reps)<=1&&effort(current,s,1));
 const kind:ReferenceKind=exact.length>=2?"exact":near.length>=2?"near":exact.length?"exact":near.length?"near":pool.length?"context_changed":"first";
 const source=kind==="exact"?exact:kind==="near"?near:kind==="context_changed"?pool:[];
 const reference=source.slice(-4);
 const baseline=kind==="exact"||kind==="near"?median(reference.map(s=>s.score)):null;
 // A single historical set is useful to display, but not a baseline estimate.
 const difference=baseline!==null&&reference.length>=2?100*(current.score/baseline-1):null;
 return {current,reference,kind,median:reference.length>=2?baseline:null,difference,gapDays,phaseCount,olderCount:reference.filter(s=>age(current,s)>42).length,oldestDays:reference.length?Math.round(age(current,reference[0])):null,missingRpe:current.rpe===null||reference.some(s=>s.rpe===null)};
}
