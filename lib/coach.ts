import {verdict} from "./decision";
import {analyze,experimentResults,median,percent,percentile,shortDate} from "./analytics";
import type {Dataset,Experiment,Session} from "./types";
import {historyBridge,LOG_GAP_DAYS} from "./history-bridge";
const DAY=86400000;
export const TOPICS=["overview","progress","order","alternatives","volume","frequency","spacing","experiments"] as const;
export type Topic=typeof TOPICS[number];
export const GOALS=["strength","general","consistency"] as const;
export type Goal=typeof GOALS[number];
export type TrendState="Progressing"|"Possible plateau"|"Lower logged output"|"Mixed trend"|"Insufficient comparable data"|"No recent comparable sessions";
export type Trend={id:string;title:string;state:TrendState;samples:Session[];early:Session[];recent:Session[];delta:number|null;spread:number|null;effortMissing:boolean;reason:string;span:number;total:number};
export type Recommendation={id:string;topic:Topic;title:string;evidence:string;action:string;limitation:string;level:"observe"|"review"|"test";targetId?:string;findingId?:string;factorId?:string;alternatives?:string[];facts?:Record<string,number|string|boolean|null>};
type MuscleRow={muscle:string;recentSets:number;previousSets:number;recentDays:number;previousDays:number};
export type CoachReport={trends:Trend[];recommendations:Recommendation[];muscles:MuscleRow[];counts:{recentWorkouts:number;previousWorkouts:number;excludedSets:number;completeWindow:boolean;unknownMuscleSets:number};asOf:string|null};
const date=(s:string)=>Date.parse(s);
const sortSessions=(xs:Session[])=>[...xs].sort((a,b)=>a.date.localeCompare(b.date)||a.workoutId.localeCompare(b.workoutId));
const pct=(a:number,b:number)=>100*(a/b-1);
// Exact context strata guard against rep, order, exercise and effort changes masquerading as progression.
function signature(s:Session){return JSON.stringify([s.workoutSignature,s.before,s.position,s.reps,s.rpe,s.setType,s.before.map(id=>s.otherSetCounts[id]??0)]);}
export function progressTrends(ss:Session[],asOf:string|null):Trend[]{
 const anchor=asOf?date(asOf):NaN,by=new Map<string,Session[]>();
 for(const s of ss){if(!Number.isFinite(date(s.date))||!Number.isFinite(s.score)||s.score<=0)continue;const group=by.get(s.exerciseId)??[];group.push(s);by.set(s.exerciseId,group);}
 return [...by].map(([id,all]):Trend=>{
  const unique=[...new Map(sortSessions(all).map(s=>[s.workoutId,s])).values()];
  const groups=new Map<string,Session[]>();
  for(const s of unique){if(!s.orderKnown||s.superset||!Number.isFinite(anchor)||date(s.date)>anchor||anchor-date(s.date)>84*DAY)continue;const key=signature(s);const v=groups.get(key)??[];v.push(s);groups.set(key,v);}
  // A previous logging gap is not a permanent veto: evaluate only the latest uninterrupted phase of each context.
  const phases=[...groups].map(([key,xs])=>{let start=0;for(let i=1;i<xs.length;i++)if(date(xs[i].date)-date(xs[i-1].date)>LOG_GAP_DAYS*DAY)start=i;return [key,xs.slice(start)] as const;});
  const best=phases.filter(([,xs])=>xs.length>=8&&date(xs.at(-1)!.date)-date(xs[0].date)>=28*DAY&&anchor-date(xs.at(-1)!.date)<=21*DAY&&xs.every((s,i)=>i===0||date(s.date)-date(xs[i-1].date)<=21*DAY)).sort((a,b)=>date(b[1].at(-1)!.date)-date(a[1].at(-1)!.date)||b[1].length-a[1].length||a[0].localeCompare(b[0]))[0]?.[1];
  const base={id,title:unique[0].exerciseTitle,samples:best??[],early:[] as Session[],recent:[] as Session[],delta:null,spread:null,effortMissing:false,span:0,total:unique.length};
  if(!best){const stale=unique.every(s=>anchor-date(s.date)>21*DAY);return {...base,state:stale?"No recent comparable sessions":"Insufficient comparable data",reason:stale?"No eligible first set in the latest 21 logged days.":"Need ≥8 sets in one rep, effort and workout-context group over ≥28 days, with no gaps over 21 days."};}
  const early=best.slice(0,4),recent=best.slice(-4),a=median(early.map(s=>s.score))!,b=median(recent.map(s=>s.score))!,delta=pct(b,a);
  const mid=median(best.map(s=>s.score))!;
  const widths=[early,recent].map(w=>100*(percentile(w.map(s=>s.score),.75)!-percentile(w.map(s=>s.score),.25)!)/mid);
  const spread=Math.max(...widths);
  // Compare middle blocks with early/late medians to avoid labeling a U-shaped or erratic trajectory as stable.
  const blocks=[] as number[];for(let i=0;i<best.length;i+=4){const block=best.slice(i,i+4);if(block.length>=3)blocks.push(median(block.map(s=>s.score))!);}
  const pathRange=100*(Math.max(...blocks,a,b)-Math.min(...blocks,a,b))/mid;
  const state:TrendState=spread>5?"Mixed trend":delta>=2?"Progressing":delta<=-2?"Lower logged output":pathRange<=5?"Possible plateau":"Mixed trend";
  const reason=state==="Possible plateau"?"The early and recent medians differ by less than 2%, and the observed blocks remain within a 5% band.":state==="Mixed trend"?"The recorded performance is variable or follows a non-flat trajectory.":state==="Progressing"?"Recent comparable first sets show higher logged output.":"Recent comparable first sets show lower logged output.";
  return {...base,state,reason,early,recent,delta,spread,effortMissing:best[0].rpe===null,span:Math.round((date(best.at(-1)!.date)-date(best[0].date))/DAY)};
 }).sort((a,b)=>a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
}
function volume(data:Dataset){
 const workouts=[...new Map(data.workouts.filter(w=>Number.isFinite(date(w.start))).map(w=>[w.id,w])).values()].sort((a,b)=>a.start.localeCompare(b.start));
 const latest=workouts.at(-1)?.start??null,anchor=latest?Date.parse(latest.slice(0,10)+"T00:00:00Z"):NaN;
 const rows=new Map<string,{recentSets:number;previousSets:number;recentDays:Set<string>;previousDays:Set<string>}>();
 let recentWorkouts=0,previousWorkouts=0,excludedSets=0,unknownMuscleSets=0;
 const completeWindow=Boolean(workouts[0]&&date(workouts[0].start)<=anchor-56*DAY);
 for(const w of workouts){
  const t=date(w.start);if(t>=anchor||t<anchor-56*DAY)continue;const recent=t>=anchor-28*DAY;
  if(recent)recentWorkouts++;else previousWorkouts++;
  for(const e of w.exercises){
   const setCounts=new Map<number,number>();for(const set of e.sets)setCounts.set(set.index,(setCounts.get(set.index)??0)+1);
   for(const s of e.sets){
    if(s.type==="warmup"||s.type==="dropset")continue;
    if(setCounts.get(s.index)!==1||(s.type!=="normal"&&s.type!=="failure")||!e.template||!s.reps||!Number.isInteger(s.reps)||s.reps<1||(["weight_reps","weighted_bodyweight","assisted_bodyweight","bodyweight_assisted_reps","bodyweight_weighted_reps"].includes(e.template.type)&&(s.weightKg===null||!Number.isFinite(s.weightKg)||s.weightKg<0))||!["weight_reps","reps","reps_only","bodyweight_reps","weighted_bodyweight","assisted_bodyweight","bodyweight_assisted_reps","bodyweight_weighted_reps"].includes(e.template.type)){excludedSets++;continue;}
    const muscle=e.template.primaryMuscle.trim().toLowerCase();
    if(!muscle||["unknown","other","none","full_body","cardio"].includes(muscle)){unknownMuscleSets++;continue;}
    const row=rows.get(muscle)??{recentSets:0,previousSets:0,recentDays:new Set<string>(),previousDays:new Set<string>()};
    if(recent){row.recentSets++;row.recentDays.add(w.start.slice(0,10));}else{row.previousSets++;row.previousDays.add(w.start.slice(0,10));}rows.set(muscle,row);
   }
  }
 }
 return {muscles:[...rows].map(([muscle,r])=>({muscle,recentSets:r.recentSets,previousSets:r.previousSets,recentDays:r.recentDays.size,previousDays:r.previousDays.size})).sort((a,b)=>b.recentSets-a.recentSets||a.muscle.localeCompare(b.muscle)),counts:{recentWorkouts,previousWorkouts,excludedSets,completeWindow,unknownMuscleSets},asOf:latest};
}
export function coachReport(data:Dataset,analysis:ReturnType<typeof analyze>,experiments:Experiment[],goal:Goal):CoachReport{
 const v=volume(data),trends=progressTrends(analysis.sessions,v.asOf),recommendations:Recommendation[]=[];
 const add=(r:Recommendation)=>recommendations.push(r);
 for(const t of trends){
  const bridge=t.delta===null?historyBridge(analysis.sessions,t.id):null;
  const evidence=t.delta===null?(bridge&&bridge.kind!=="first"?t.reason+" "+(bridge.difference!==null?`Historical reference: ${percent(bridge.difference)} against ${bridge.reference.length} earlier sets. Descriptive only.`:`Historical reference: ${bridge.reference.length} earlier records, no comparable estimate.`):t.reason):`${percent(t.delta)} median first-set e1RM · 4 + 4 comparable sessions over ${t.span} days.`;
  const limitation="Logged first sets are not measured maximal strength or muscle growth. "+(t.effortMissing?"RPE is missing; effort could have changed.":"Recorded RPE is not a direct measure of effort or recovery.");
  add({id:"progress:"+t.id,facts:{state:t.state,delta:t.delta,matchedSessions:t.samples.length,spanDays:t.span,effortMissing:t.effortMissing},topic:"progress",title:t.title+" · "+t.state,evidence,action:t.state==="Possible plateau"?"Review the goal and your progression method. If appropriate, test a different comfortable rep range or one familiar alternative, establish its own baseline, and keep other variables stable. Compare subsequent like-for-like sessions before calling it an improvement.":t.state==="Lower logged output"?"Review changes in technique, equipment, effort and schedule. Avoid forcing heavier loads based on this flag.":t.state==="Progressing"?"Keep tracking the existing approach; the observed increase does not establish that the current plan caused it.":t.state==="Mixed trend"?"Review individual sessions before modifying the program. Compare a consistent rep and effort range.":"Collect more comparable sets in your normal training schedule; no program change is justified by this result alone.",limitation,level:t.state==="Possible plateau"||t.state==="Lower logged output"?"review":"observe",targetId:t.id});
  if(t.state==="Possible plateau"||t.state==="Lower logged output"){
   const template=data.templates.find(x=>x.id===t.id);
   const other=data.templates.filter(x=>x.id!==t.id&&x.type==="weight_reps"&&x.primaryMuscle===template?.primaryMuscle&&Boolean(x.primaryMuscle)&&!["unknown","other","none","full_body","cardio"].includes(x.primaryMuscle.toLowerCase())&&analysis.sessions.some(s=>s.exerciseId===x.id)).sort((a,b)=>Number(b.equipment!==template?.equipment)-Number(a.equipment!==template?.equipment)||a.title.localeCompare(b.title)).slice(0,3);
   add({id:"alternatives:"+t.id,facts:{state:t.state,delta:t.delta,alternativeCount:other.length},topic:"alternatives",title:"Consider an alternative for "+t.title,evidence:evidence+(other.length?" · Other logged same-primary-muscle movements exist.":" · No logged comparable muscle-group alternatives."),action:other.length?"If the current movement no longer fits your goal, discuss or test one of the listed, familiar alternatives. Establish its own baseline; do not compare weights between exercises.":"Review technique, equipment fit and programming before choosing another exercise. No replacement is identified in the logged data.",limitation:"Same primary muscle does not mean equivalent movement, stimulus or suitability; stagnation alone does not establish a need to switch.",level:"review",targetId:t.id,alternatives:other.map(x=>x.title)});
  }
 }
 const findings=analysis.findings.filter(f=>f.status==="Repeated direction"&&f.delta!==null&&Math.abs(f.delta)>=2);
 for(const f of findings){
  const direction=f.delta!<0?"lower":"higher";
  if(f.kind==="order")add({id:"order:"+f.id,facts:{delta:f.delta,pairs:f.pairs.length,laterDelta:f.laterMedian,laterPairs:f.laterPairs.length},topic:"order",title:"Test order: "+f.target,evidence:`${percent(f.delta)} when ${f.factor} comes first · ${f.pairs.length} pairs · later ${percent(f.laterMedian)} (${f.laterPairs.length} pairs).`,action:goal==="strength"?`If ${f.target} is your priority, compare ${f.target} ${direction==="lower"?"before":"after"} ${f.factor} with the other order in Experiment Lab.`:"If order fits your priorities and normal program, compare both sequences without adding sets or intensity.",limitation:"Non-random logged sessions may differ in unmeasured conditions. Repeated direction is not causal proof.",level:"test",targetId:f.targetId,findingId:f.id,factorId:f.factorId});
  else add({id:"spacing:"+f.id,facts:{delta:f.delta,pairs:f.pairs.length,laterDelta:f.laterMedian,laterPairs:f.laterPairs.length},topic:"spacing",title:"Review logged spacing: "+f.target,evidence:`${f.factor} vs 48–72 h · ${percent(f.delta)} · ${f.pairs.length} pairs; later ${percent(f.laterMedian)}.`,action:"Review this association alongside your existing schedule and priorities; do not shorten or lengthen rest solely because of this estimate.",limitation:"Elapsed time between logs is not physiological recovery and cannot estimate readiness or injury risk.",level:"review",targetId:f.targetId,findingId:f.id});
 }
 for(const r of v.muscles){
  if(v.counts.completeWindow&&r.previousSets>0&&Math.abs(pct(r.recentSets,r.previousSets))>=25){
   add({id:"volume:"+r.muscle,facts:{previousSets:r.previousSets,recentSets:r.recentSets},topic:"volume",title:"Review logged "+r.muscle.replaceAll("_"," ")+" set count",evidence:`${r.previousSets} → ${r.recentSets} primary-muscle work sets across consecutive 28-day periods.`,action:"Check whether this change was planned or reflects missing logs. Review the intended workload before changing sets.",limitation:"Only explicitly logged eligible work sets count. No indirect muscle work, effort-adjusted volume, or optimal set target is inferred.",level:"review"});
  }
  if(v.counts.completeWindow&&r.previousDays>0&&Math.abs(r.recentDays-r.previousDays)>=3){
   add({id:"frequency:"+r.muscle,facts:{previousDays:r.previousDays,recentDays:r.recentDays},topic:"frequency",title:"Review "+r.muscle.replaceAll("_"," ")+" training days",evidence:`${r.previousDays} → ${r.recentDays} logged days in consecutive 28-day periods.`,action:"Check scheduling and whether the logs are complete. Align your existing program with your goals rather than automatically adding sessions.",limitation:"Training days are based on primary-muscle set records, not physiological frequency or actual muscle recovery.",level:"review"});
  }
 }
 for(const e of experiments){const r=experimentResults(e,analysis.sessions);const t=data.templates.find(x=>x.id===e.targetId)?.title??"Target movement";
  const decision=verdict(e,r);
  if(e.sequence.length===4){
   if(decision.done){const existing=recommendations.findIndex(item=>item.id==="order:order:"+e.targetId+":"+e.factorId);if(existing>=0)recommendations.splice(existing,1);}
   add({id:"experiment:"+e.id,topic:"experiments",title:"Review experiment: "+t,evidence:`${r.accepted.length}/4 · ${r.pairs.length}/2 · B vs A ${percent(r.pilotDelta)}`,action:decision.done?(r.pilotDelta===null?"Review the recorded context; do not add workouts just to finish the test.":"Check four more suitable sessions before changing your training rule."):"Return after four suitable sessions with recorded RPE.",limitation:"Two pairs are preliminary; no training rule is established.",level:"observe",targetId:e.targetId});
   continue;
  }
  if(decision.choice){
   const existing=recommendations.findIndex(item=>item.id==="order:order:"+e.targetId+":"+e.factorId);
   if(existing>=0)recommendations.splice(existing,1);
   if(decision.choice==="apply"&&decision.prefer){
    const factor=data.templates.find(x=>x.id===e.factorId)?.title??e.factorId;
    add({id:"rule:"+e.id,topic:"experiments",title:t,evidence:"B vs A "+percent(r.delta)+" · n="+r.pairs.length,action:decision.prefer==="A"?t+" → "+factor:factor+" → "+t,limitation:"Personal experiment. Review if your priorities change.",targetId:e.targetId,level:"review"});
   }
   continue;
  }
  add({id:"experiment:"+e.id,facts:{accepted:r.accepted.length,planned:e.sequence.length,pairs:r.pairs.length,delta:r.delta},topic:"experiments",title:"Review experiment: "+t,evidence:`${r.accepted.length}/${e.sequence.length} accepted sessions · ${r.pairs.length}/4 matched pairs · B vs A ${percent(r.delta)}.`,action:r.delta===null?(r.accepted.length>=e.sequence.length?"The sequence is complete but fewer than four comparable pairs were found. Review the recorded context; do not add workouts just to finish the test.":"Continue only during your existing suitable sessions. No result is available until four comparable pairs exist."):Math.abs(r.delta)<2?"Observed difference is small; neither order is established as superior. Review exact pairs.":"Review the matched pairs and your priority exercise. The observed difference may inform your choice, but it does not prove a causal improvement.",limitation:"Fixed sequence, not a blinded randomized trial. Missing or unmatched sessions are not treated as results.",level:r.delta===null?"observe":"review",targetId:e.targetId});
 }
 return {...v,trends,recommendations};
}
const keywords:Record<Topic,RegExp>={overview:/\b(all|overview|plan|coach|recommend|everything|summary|improve)\b|wszyst|podsum|zalec|popraw|plan/i,progress:/progress|plateau|stagn|strength|stronger|sił|sile|progres|ciężar|ciezar|reps|powtór|powtor/i,order:/order|before|after|kolejno|przed|^po /i,alternatives:/alternative|replace|swap|switch|change exercise|zamie|wymian|zmien.*ćwicz|zmian.*ćwicz|zmie.*cwicz|zmian.*cwicz/i,volume:/volume|sets|objęto|objet|serii|serie|parti|mięśni|miesni/i,frequency:/frequency|schedule|often|często|czesto|ile razy|dni/i,spacing:/rest|recovery|gap|spacing|przerw|odpocz|regener/i,experiments:/experiment|test|follow.up|result|ekspery|sprawdz|wynik zmian/i};
export function questionTopic(question:string):Topic|null{
 // Specific intents before broad words; unknown requests are not silently treated as training advice.
 for(const topic of ["alternatives","spacing","order","volume","frequency","progress","experiments","overview"] as Topic[])if(keywords[topic].test(question.toLowerCase()))return topic;
 return null;
}
export function recommendationsFor(report:CoachReport,topic:Topic,targetId:string|null,goal:Goal){
 const rank=(r:Recommendation)=>r.id.startsWith("rule:")?-1:r.level==="observe"?3:goal==="consistency"?(r.topic==="frequency"||r.topic==="volume"?0:2):r.topic==="order"&&goal==="strength"?0:r.topic==="progress"?1:2;
 return report.recommendations.filter(r=>(topic==="overview"||r.topic===topic)&&(!targetId||!r.targetId||r.targetId===targetId)).sort((a,b)=>rank(a)-rank(b)||a.id.localeCompare(b.id));
}
export function questionTarget(question:string, report:CoachReport):string|null{
 const q=question.toLowerCase();return [...report.trends].sort((a,b)=>b.title.length-a.title.length).find(t=>q.includes(t.title.toLowerCase()))?.id??null;
}
export function trendEvidence(t:Trend){return [...t.early,...t.recent].map(s=>({date:shortDate(s.date),rawDate:s.date,id:s.workoutId,weight:s.weight,reps:s.reps,rpe:s.rpe,score:s.score}));}
