import type {Dataset,Exercise,Finding,Pair,Session,Workout,Experiment} from "./types";
export const MIN_PAIRS=6;
const HOUR=3600000,DAY=24*HOUR;
export const e1rm=(kg:number,reps:number)=>kg*(1+reps/30);
export const percentile=(xs:number[],p:number):number|null=>{if(!xs.length)return null;const a=[...xs].sort((a,b)=>a-b);const i=(a.length-1)*p;return a[Math.floor(i)]+(a[Math.ceil(i)]-a[Math.floor(i)])*(i%1);};
export const median=(xs:number[])=>percentile(xs,.5);
export const percent=(x:number|null)=>x===null?"—":`${x>0?"+":""}${x.toFixed(1)}%`;
export const shortDate=(date:string)=>new Intl.DateTimeFormat("en",{month:"short",day:"numeric",timeZone:"UTC"}).format(new Date(date));
const working=(e:Exercise)=>e.sets.filter(s=>s.type==="normal"||s.type==="failure");
export function sessions(data:Dataset):Session[]{
 const lastEnd=new Map<string,string>(),out:Session[]=[];
 for(const w of data.workouts){
   const counts=new Map<string,number>();w.exercises.forEach(e=>counts.set(e.id,(counts.get(e.id)??0)+1));
   for(const e of w.exercises){
     const s=working(e)[0],previous=lastEnd.get(e.id);
     // Restrict to comparable loaded movements and the first work set, 3–10 reps.
     if(!s||e.setOrderKnown===false||new Set(e.sets.map(s=>s.index)).size!==e.sets.length||e.template?.type!=="weight_reps"||!s.weightKg||s.reps===null||s.reps<3||s.reps>10||counts.get(e.id)!==1)continue;
     const hours=previous?(Date.parse(w.start)-Date.parse(previous))/HOUR:null;
     const before=w.exercises.filter(x=>x.index<e.index&&working(x).length>0);
     const after=w.exercises.filter(x=>x.index>e.index&&working(x).length>0);
     out.push({workoutId:w.id,title:w.title,date:w.start,end:w.end,exerciseId:e.id,exerciseTitle:e.title,muscle:e.template.primaryMuscle,position:e.index+1,weight:s.weightKg,reps:s.reps,rpe:s.rpe,setType:s.type,score:e1rm(s.weightKg,s.reps),previousHours:hours!==null&&hours>=0?hours:null,orderKnown:e.orderKnown&&w.exercises.every(x=>x.orderKnown&&x.setOrderKnown!==false),superset:e.supersetId!==null||[...before,...after].some(x=>x.supersetId!==null),before:before.map(x=>x.id),after:after.map(x=>x.id),priorSets:before.reduce((n,x)=>n+working(x).length,0),workoutSignature:w.exercises.filter(x=>working(x).length>0).map(x=>x.id).sort().join("|"),otherSetCounts:Object.fromEntries(before.map(x=>[x.id,working(x).length]))});
   }
   for(const e of w.exercises) if(working(e).length)lastEnd.set(e.id,w.end);
 }
 return out;
}
const age=(a:Session,b:Session)=>Math.abs(Date.parse(a.date)-Date.parse(b.date))/DAY;
export function mismatch(a:Session,b:Session,kind:"order"|"spacing",factorId:string){
 if(a.workoutId===b.workoutId||a.exerciseId!==b.exerciseId)return "Different movement or duplicate session";
 if(a.setType!==b.setType)return "Different set types";
 if(age(a,b)>42)return "Over 42 days apart";
 if(Math.abs(a.reps-b.reps)>1)return "Reps differ by more than one";
 if((a.rpe===null)!==(b.rpe===null))return "RPE missing on one side";
 if(a.rpe!==null&&b.rpe!==null&&Math.abs(a.rpe-b.rpe)>1)return "RPE differs by more than one";
 if(!a.orderKnown||!b.orderKnown||a.superset||b.superset)return "Ambiguous order or superset";
 if(a.workoutSignature!==b.workoutSignature)return "Different exercise mix";
 const preceding=(s:Session)=>s.before.filter(x=>kind==="spacing"||x!==factorId);
 if(JSON.stringify(preceding(a))!==JSON.stringify(preceding(b)))return "Different preceding movements or order";
 if(kind==="order"){
   if(preceding(a).some(x=>Math.abs((a.otherSetCounts[x]??0)-(b.otherSetCounts[x]??0))>1))return "Different preceding set counts";
   if(a.previousHours!==null&&b.previousHours!==null&&Math.abs(a.previousHours-b.previousHours)>48)return "Training gaps differ by over 48 hours";
   if((a.previousHours===null)!==(b.previousHours===null))return "Previous session gap missing on one side";
 }else if(Math.abs(a.priorSets-b.priorSets)>2)return "Different preceding set counts";
 return null;
}
const comparisonCost=(a:Session,b:Session,kind:"order"|"spacing",factorId:string):number|null=>{
 if(mismatch(a,b,kind,factorId))return null;
 return age(a,b)+Math.abs(a.reps-b.reps)*5+Math.abs((a.rpe??0)-(b.rpe??0))*3;
};
export function matchPairs(exposed:Session[],control:Session[],kind:"order"|"spacing",factorId:string):Pair[]{
 const possible:Pair[]=[];
 // Search only the eligible 42-day neighbourhood, rather than an all-history Cartesian scan.
 const ordered=control.map(s=>({s,time:Date.parse(s.date)})).filter(x=>Number.isFinite(x.time)).sort((a,b)=>a.time-b.time||a.s.workoutId.localeCompare(b.s.workoutId));
 const lowerBound=(time:number)=>{let lo=0,hi=ordered.length;while(lo<hi){const mid=(lo+hi)>>>1;if(ordered[mid].time<time)lo=mid+1;else hi=mid;}return lo;};
 for(const a of exposed){const time=Date.parse(a.date);if(!Number.isFinite(time)||!Number.isFinite(a.score)||a.score<=0)continue;for(let i=lowerBound(time-42*DAY);i<ordered.length&&ordered[i].time<=time+42*DAY;i++){const b=ordered[i].s;if(!Number.isFinite(b.score)||b.score<=0)continue;const cost=comparisonCost(a,b,kind,factorId);if(cost!==null)possible.push({exposed:a,control:b,delta:100*(a.score/b.score-1),cost});}}
 possible.sort((a,b)=>a.cost-b.cost||a.exposed.date.localeCompare(b.exposed.date)||a.control.date.localeCompare(b.control.date)||a.exposed.workoutId.localeCompare(b.exposed.workoutId)||a.control.workoutId.localeCompare(b.control.workoutId));
 // Conditions are mutually exclusive. If a caller supplies overlap, omit those ambiguous IDs.
 const controlIds=new Set(control.map(s=>s.workoutId));
 const both=new Set(exposed.filter(a=>controlIds.has(a.workoutId)).map(s=>s.workoutId));
 const edges=new Map<string,Pair[]>();for(const p of possible){if(both.has(p.exposed.workoutId)||both.has(p.control.workoutId))continue;const list=edges.get(p.exposed.workoutId)??[];list.push(p);edges.set(p.exposed.workoutId,list);}
 // Maximize unique pairs by augmenting paths, preferring low-cost candidates.
 const matched=new Map<string,Pair>();
 const assign=(id:string,seen:Set<string>):boolean=>{for(const edge of edges.get(id)??[]){const c=edge.control.workoutId;if(seen.has(c))continue;seen.add(c);const old=matched.get(c);if(!old||assign(old.exposed.workoutId,seen)){matched.set(c,edge);return true;}}return false;};
 for(const id of [...edges.keys()].sort((a,b)=>(edges.get(a)!.length-edges.get(b)!.length)||a.localeCompare(b)))assign(id,new Set());
 return [...matched.values()].sort((a,b)=>a.exposed.date.localeCompare(b.exposed.date)||a.exposed.workoutId.localeCompare(b.exposed.workoutId));
}
// Agreement is a descriptive directional count, not a significance test.
export function directionAgreement(pairs:Pair[],direction:number){return pairs.length?pairs.filter(p=>Math.sign(p.delta)===Math.sign(direction)&&direction!==0).length/pairs.length:0;}
export function strictSubset(pairs:Pair[]){const exact=pairs.filter(p=>p.exposed.reps===p.control.reps&&p.exposed.rpe!==null&&p.control.rpe!==null&&p.exposed.rpe===p.control.rpe);return {count:exact.length,delta:exact.length>=MIN_PAIRS?median(exact.map(p=>p.delta)):null};}
function summarize(id:string,kind:"order"|"spacing",target:Session,factorId:string,factor:string,description:string,pairs:Pair[],laterPairs:Pair[]):Finding{
 const ds=pairs.map(p=>p.delta),m=median(ds),lm=median(laterPairs.map(p=>p.delta));
 let status:Finding["status"]=pairs.length<MIN_PAIRS?"Insufficient data":pairs.length<12?"Exploratory":"More observations";
 const strict=strictSubset(pairs);
 if(!(strict.delta!==null&&m!==null&&Math.abs(strict.delta)>=2&&Math.sign(m)!==Math.sign(strict.delta))&&pairs.length>=MIN_PAIRS&&laterPairs.length>=4&&m!==null&&lm!==null&&Math.abs(m)>=2&&Math.abs(lm)>=2&&Math.sign(m)===Math.sign(lm)&&directionAgreement(pairs,m)>=2/3&&directionAgreement(laterPairs,lm)>=2/3)status="Repeated direction";
 return {id,kind,targetId:target.exerciseId,target:target.exerciseTitle,factorId,factor,title:kind==="order"?`${target.exerciseTitle} after ${factor}`:`${target.exerciseTitle}: ${factor} gap`,description,delta:pairs.length>=MIN_PAIRS?m:null,pairs,median:m,q1:percentile(ds,.25),q3:percentile(ds,.75),positive:ds.filter(x=>x>0).length,negative:ds.filter(x=>x<0).length,rpeMissing:pairs.filter(p=>p.exposed.rpe===null||p.control.rpe===null).length,status,laterPairs,laterMedian:lm};
}
function chronologicalGroups(all:Session[]){
 const sorted=[...all].sort((a,b)=>a.date.localeCompare(b.date)||a.workoutId.localeCompare(b.workoutId));
 // Reserve a later, non-overlapping chronological sample only for substantial histories.
 const cut=sorted.length>=32?Math.floor(sorted.length*.75):sorted.length;
 return [sorted.slice(0,cut),sorted.slice(cut)] as const;
}
export function analyze(data:Dataset):{sessions:Session[];findings:Finding[];targets:{id:string;title:string;count:number}[]}{
 const ss=sessions(data),by=new Map<string,Session[]>(),titles=new Map(data.templates.map(t=>[t.id,t.title]));
 for(const s of ss){const v=by.get(s.exerciseId)??[];v.push(s);by.set(s.exerciseId,v);}
 const targets=[...by].map(([id,a])=>({id,title:a[0].exerciseTitle,count:a.length})).sort((a,b)=>b.count-a.count||a.id.localeCompare(b.id));
 const findings:Finding[]=[];
 for(const {id} of targets.slice(0,40)){const all=by.get(id)!;
  // A pair is a candidate only; MIN_PAIRS still governs a headline effect.
  if(all.length<2)continue;const [main,later]=chronologicalGroups(all);
  const factors=new Map<string,{before:number;after:number}>();
  for(const s of main)if(s.orderKnown&&!s.superset)for(const f of new Set([...s.before,...s.after])){if(s.before.includes(f)&&s.after.includes(f))continue;const v=factors.get(f)??{before:0,after:0};if(s.before.includes(f))v.before++;else v.after++;factors.set(f,v);}
  // Candidate selection by availability, not effect size; limit multiplicity.
  for(const [f] of [...factors].filter(([,v])=>v.before>0&&v.after>0).sort((a,b)=>Math.min(b[1].before,b[1].after)-Math.min(a[1].before,a[1].after)||a[0].localeCompare(b[0])).slice(0,5)){
   const pairsFor=(xs:Session[])=>matchPairs(xs.filter(s=>s.before.includes(f)&&!s.after.includes(f)),xs.filter(s=>s.after.includes(f)&&!s.before.includes(f)),"order",f);
   const p=pairsFor(main);if(!p.length)continue;
   findings.push(summarize(`order:${id}:${f}`,"order",all[0],f,titles.get(f)??f,`First work set when ${titles.get(f)??f} precedes the target vs. when it follows, within the same exercise composition, even if the workout was renamed.`,p,pairsFor(later)));
  }
  for(const [label,min,max] of [["0–24h",0,24],["24–48h",24,48],["72–120h",72,120],["120h+",120,Infinity]] as [string,number,number][]){
   const pairsFor=(xs:Session[])=>matchPairs(xs.filter(s=>s.previousHours!==null&&s.previousHours>=min&&s.previousHours<max),xs.filter(s=>s.previousHours!==null&&s.previousHours>=48&&s.previousHours<72),"spacing",label);
   const p=pairsFor(main);if(p.length)findings.push(summarize(`spacing:${id}:${label}`,"spacing",all[0],label,label,`Elapsed time since previous logged session of the same exercise vs. 48–72 hours. Not a measurement of physiological recovery.`,p,pairsFor(later)));
  }
 }
 findings.sort((a,b)=>Number(b.delta!==null)-Number(a.delta!==null)||b.pairs.length-a.pairs.length||a.id.localeCompare(b.id));
 return {sessions:ss,findings,targets};
}
export function autopsy(id:string,targetId:string,ss:Session[]){
 const current=ss.find(s=>s.workoutId===id&&s.exerciseId===targetId);if(!current)return null;
 const matches=ss.filter(s=>Date.parse(s.date)<Date.parse(current.date)&&comparisonCost(current,s,"spacing","")!==null).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8);
 const baseline=median(matches.map(s=>s.score));return {current,matches,baseline,delta:baseline!==null&&matches.length>=3?100*(current.score/baseline-1):null};
}
export function experimentResults(exp:Experiment,ss:Session[]){
 const relevant=[...new Map(ss.filter(s=>s.exerciseId===exp.targetId&&s.orderKnown&&!s.superset&&Date.parse(s.date)>=Date.parse(exp.createdAt)).sort((a,b)=>a.date.localeCompare(b.date)||a.workoutId.localeCompare(b.workoutId)).map(s=>[s.workoutId,s])).values()];
 const observed=relevant.flatMap<{variant:"A"|"B";session:Session}>(s=>s.after.includes(exp.factorId)&&!s.before.includes(exp.factorId)?[{variant:"A" as const,session:s}]:s.before.includes(exp.factorId)&&!s.after.includes(exp.factorId)?[{variant:"B" as const,session:s}]:[]);
 const accepted:typeof observed=[];let i=0;for(const o of observed){if(i>=(exp.extensionFrom??8)&&exp.extensionAt&&Date.parse(o.session.date)<Date.parse(exp.extensionAt))continue;if(i<exp.sequence.length&&o.variant===exp.sequence[i]){accepted.push(o);i++;}}
 const pairs=matchPairs(accepted.filter(o=>o.variant==="B").map(o=>o.session),accepted.filter(o=>o.variant==="A").map(o=>o.session),"order",exp.factorId);
 const paired=new Set(pairs.flatMap(p=>[p.control.workoutId,p.exposed.workoutId]));
 const unmatched=accepted.filter(o=>!paired.has(o.session.workoutId)).map(o=>{
 const others=accepted.filter(x=>x.variant!==o.variant).sort((a,b)=>age(o.session,a.session)-age(o.session,b.session));
 const compatible=others.some(x=>!mismatch(o.session,x.session,"order",exp.factorId));
 const reason=!others.length?"Waiting for opposite variant":compatible?"Compatible session already paired":mismatch(o.session,others[0].session,"order",exp.factorId)!;
 return {...o,reason};
 });
 const pilotPairs=pairs.filter(p=>p.control.rpe!==null&&p.exposed.rpe!==null);
 const pilotDelta=exp.sequence.length===4&&accepted.length===4&&pilotPairs.length===2?median(pilotPairs.map(p=>p.delta)):null;
 return {accepted,observed,pairs,unmatched,pilotDelta,delta:accepted.length===exp.sequence.length&&pairs.length>=4?median(pairs.map(p=>p.delta)):null};
}
export function eligibleWorkoutList(data:Dataset,ss:Session[]):Workout[]{const ids=new Set(ss.map(s=>s.workoutId));return data.workouts.filter(w=>ids.has(w.id)).reverse();}

// Descriptive coverage works even for fixed-order routines and small samples.
// It never promotes a coverage count or change in medians into a causal finding.
export function coverage(ss:Session[],data:Dataset){
 const ordered=ss.filter(s=>s.orderKnown&&!s.superset),factors=new Map<string,{id:string;title:string;before:number;after:number}>();
 const titles=new Map(data.templates.map(t=>[t.id,t.title]));
 for(const s of ordered)for(const id of new Set([...s.before,...s.after])){
  if(s.before.includes(id)&&s.after.includes(id))continue;
  const f=factors.get(id)??{id,title:titles.get(id)??id,before:0,after:0};
  if(s.before.includes(id))f.before++;else f.after++;factors.set(id,f);
 }
 const rows=[...factors.values()].sort((a,b)=>b.before+b.after-a.before-a.after||a.id.localeCompare(b.id));
 const sorted=[...ss].sort((a,b)=>a.date.localeCompare(b.date));
 const count=Math.min(4,Math.floor(sorted.length/2));
 const early=count>=3?median(sorted.slice(0,count).map(s=>s.score)):null;
 const recent=count>=3?median(sorted.slice(-count).map(s=>s.score)):null;
 const progression=early!==null&&recent!==null?100*(recent/early-1):null;
 return {total:ss.length,orderEligible:ordered.length,first:ordered.filter(s=>s.position===1).length,positions:new Set(ordered.map(s=>s.position)).size,rpeLogged:ss.filter(s=>s.rpe!==null).length,rows,early,recent,progression,windowCount:count};
}

/** Same-condition variation: disjoint, chronological comparison pairs, exact reps and RPE. */
export function typicalVariation(f:Finding){
 const controls=[...new Map(f.pairs.map(p=>[p.control.workoutId,p.control])).values()].sort((a,b)=>a.date.localeCompare(b.date)||a.workoutId.localeCompare(b.workoutId));
 const changes:number[]=[],used=new Set<string>();
 for(let i=0;i<controls.length;i++){
  const a=controls[i];if(used.has(a.workoutId)||a.rpe===null)continue;
  for(let j=i+1;j<controls.length;j++){
   const b=controls[j];if(age(a,b)>42)break;
   if(used.has(b.workoutId)||b.rpe===null||a.reps!==b.reps||a.rpe!==b.rpe||mismatch(a,b,"spacing","")||a.before.some(id=>a.otherSetCounts[id]!==b.otherSetCounts[id]))continue;
   changes.push(100*Math.abs(b.score/a.score-1));used.add(a.workoutId);used.add(b.workoutId);break;
  }
 }
 return {count:changes.length,value:changes.length>=4?median(changes):null};
}
