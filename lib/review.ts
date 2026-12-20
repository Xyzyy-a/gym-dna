import {median,strictSubset} from "./analytics";
import type {Finding,Session} from "./types";
const day=86400000;
// Anchor the comparison on the most recent eligible lift. Never hunt for a better result.
export function sameLoad(history:Session[],id:string){
 const rows=history.filter(s=>s.exerciseId===id&&Number.isFinite(Date.parse(s.date))&&s.orderKnown&&!s.superset&&s.weight>0&&Number.isFinite(s.weight)&&Number.isInteger(s.reps)&&s.reps>=3&&s.reps<=10)
 .sort((a,b)=>b.date.localeCompare(a.date)||a.workoutId.localeCompare(b.workoutId));
 const latest=rows[0];if(!latest)return null;
 const context=(s:Session)=>JSON.stringify([s.workoutSignature,s.before,s.before.map(x=>s.otherSetCounts[x]),s.setType,s.rpe,s.position]);
 const key=context(latest),used=new Set([latest.workoutId]);
 const previous=rows.slice(1).filter(s=>{
 const elapsed=Date.parse(latest.date)-Date.parse(s.date);
 if(used.has(s.workoutId)||elapsed<=0||elapsed>84*day||s.weight!==latest.weight||context(s)!==key)return false;
 used.add(s.workoutId);return true;
 }).slice(0,5);
 const baseline=previous.length>=3?median(previous.map(s=>s.reps)):null;
 return {latest,previous,baseline,change:baseline===null?null:latest.reps-baseline};
}
export function contradicts(f:Finding){
 const strict=strictSubset(f.pairs);
 return f.delta!==null&&strict.delta!==null&&Math.abs(strict.delta)>=2&&Math.sign(f.delta)!==Math.sign(strict.delta);
}
export function featured(findings:Finding[]){
 return findings.find(f=>f.kind==="order"&&f.status==="Repeated direction"&&!contradicts(f))??
 findings.find(f=>f.kind==="order"&&f.delta!==null)??findings.find(f=>f.delta!==null)??findings[0];
}
