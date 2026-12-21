import {experimentResults,matchPairs,median,MIN_PAIRS} from "./analytics";
import type {Dataset,Experiment,Session} from "./types";
type Reason="paired"|"accepted"|"sequence"|"order"|"factor"|"ineligible";
export function experimentAudit(exp:Experiment,data:Dataset,ss:Session[]){
 const start=Date.parse(exp.createdAt),r=experimentResults(exp,ss),accepted=new Set(r.accepted.map(o=>o.session.workoutId)),paired=new Set(r.pairs.flatMap(p=>[p.exposed.workoutId,p.control.workoutId]));
 const classify=(s:Session)=>s.orderKnown&&!s.superset?(s.before.includes(exp.factorId)&&!s.after.includes(exp.factorId)?"B":s.after.includes(exp.factorId)&&!s.before.includes(exp.factorId)?"A":null):null;
 const unique=[...new Map(ss.filter(s=>s.exerciseId===exp.targetId&&Number.isFinite(Date.parse(s.date))).sort((a,b)=>a.date.localeCompare(b.date)||a.workoutId.localeCompare(b.workoutId)).map(s=>[s.workoutId,s])).values()];
 const past=unique.filter(s=>Date.parse(s.date)<start),a=past.filter(s=>classify(s)==="A"),b=past.filter(s=>classify(s)==="B"),pairs=matchPairs(b,a,"order",exp.factorId);
 const byWorkout=new Map(unique.map(s=>[s.workoutId,s]));
 const future=[...new Map(data.workouts.filter(w=>Date.parse(w.start)>=start).map(w=>[w.id,w])).values()].sort((a,b)=>a.start.localeCompare(b.start)||a.id.localeCompare(b.id));
 const target=future.filter(w=>w.exercises.some(e=>e.id===exp.targetId));
 const rows=target.map(w=>{const s=byWorkout.get(w.id);const reason:Reason=paired.has(w.id)?"paired":accepted.has(w.id)?"accepted":!s?"ineligible":!s.orderKnown||s.superset?"order":!classify(s)?"factor":"sequence";return {id:w.id,date:w.start,title:w.title,variant:s?classify(s):null,reason};});
 return {result:r,archive:{a:a.length,b:b.length,pairs,delta:pairs.length>=MIN_PAIRS?median(pairs.map(p=>p.delta)):null},checked:future.length,targetCount:target.length,rows};
}
