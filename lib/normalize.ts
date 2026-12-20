import type {Dataset,Exercise,SetType,Template,Workout,WorkSet} from "./types";
type Obj=Record<string,unknown>;
const obj=(x:unknown):Obj=>x!==null&&typeof x==="object"&&!Array.isArray(x)?x as Obj:{};
const arr=(x:unknown):unknown[]=>Array.isArray(x)?x:[];
const str=(x:unknown,fallback="")=>typeof x==="string"&&x.trim()?x.trim():fallback;
const num=(x:unknown)=>typeof x==="number"&&Number.isFinite(x)?x:null;
const iso=(x:unknown)=>typeof x==="string"&&Number.isFinite(Date.parse(x))?new Date(x).toISOString():null;
const unique=<T extends {id:string}>(xs:T[])=>Array.from(new Map(xs.map(x=>[x.id,x])).values());
export function normalizeTemplates(raw:unknown[]):Template[]{
  return unique(raw.flatMap(x=>{const t=obj(x);const id=str(t.id);if(!id)return[];
    return [{id,title:str(t.title,id),type:str(t.type),primaryMuscle:str(t.primary_muscle_group,"unknown"),secondaryMuscles:arr(t.secondary_muscle_groups).filter((x):x is string=>typeof x==="string"),equipment:str(t.equipment,"unknown")}];
  }));
}
function normalizeSet(raw:unknown,i:number):WorkSet|null{
  const s=obj(raw);const type=str(s.type) as SetType;
  if(!["normal","warmup","failure","dropset"].includes(type))return null;
  const weight=num(s.weight_kg);const reps=num(s.reps);const rpe=num(s.rpe);
  return {index:num(s.index)??i,type,weightKg:weight!==null&&weight>=0?weight:null,reps:reps!==null&&reps>=0&&Number.isInteger(reps)?reps:null,rpe:rpe!==null&&rpe>=6&&rpe<=10?rpe:null};
}
export function normalizeDataset(rawWorkouts:unknown[],rawTemplates:unknown[],synthetic=false):Dataset{
  const templates=normalizeTemplates(rawTemplates);const byId=new Map(templates.map(t=>[t.id,t]));const warnings:string[]=[];let invalid=0,ambiguous=0,ambiguousSets=0;
  const valid:Workout[]=rawWorkouts.flatMap(item=>{
    const w=obj(item),id=str(w.id),start=iso(w.start_time),end=iso(w.end_time);
    if(!id||!start||!end||end<start){invalid++;return[];}
    const source=arr(w.exercises).map(obj),indexes=source.map(e=>num(e.index));
    const exerciseIds=source.map(e=>str(e.exercise_template_id));
    const orderKnown=indexes.every(x=>x!==null&&Number.isInteger(x)&&x>=0)&&new Set(indexes).size===indexes.length&&exerciseIds.every(Boolean)&&new Set(exerciseIds).size===exerciseIds.length&&source.every(e=>e.superset_id===null||e.superset_id===undefined||(typeof e.superset_id==="number"&&Number.isInteger(e.superset_id)&&e.superset_id>=0));
    if(!orderKnown)ambiguous++;
    const exercises:Exercise[]=source.flatMap((e,i)=>{
      const eid=str(e.exercise_template_id);if(!eid)return[];
      const rawSets=arr(e.sets),setIndexes=rawSets.map(x=>num(obj(x).index));
      const setOrderKnown=setIndexes.every(x=>x!==null&&Number.isInteger(x)&&x>=0)&&new Set(setIndexes).size===setIndexes.length&&rawSets.every(x=>["normal","warmup","failure","dropset"].includes(str(obj(x).type)));
      if(!setOrderKnown)ambiguousSets++;
      const sets=rawSets.map(normalizeSet).filter((s):s is WorkSet=>s!==null).sort((a,b)=>a.index-b.index);
      return [{id:eid,title:str(e.title,byId.get(eid)?.title??eid),index:num(e.index)??i,orderKnown,setOrderKnown,supersetId:num(e.superset_id),template:byId.get(eid)??null,sets}];
    }).sort((a,b)=>a.index-b.index);
    return [{id,title:str(w.title,"Workout"),start,end,updated:iso(w.updated_at)??end,exercises}];
  });
  const latest=new Map<string,Workout>();for(const w of valid){const old=latest.get(w.id);if(!old||w.updated>=old.updated)latest.set(w.id,w);}
  if(invalid)warnings.push(`${invalid} workouts skipped: invalid identity or dates.`);
  if(ambiguous)warnings.push(`${ambiguous} workouts have ambiguous exercise order; excluded from order comparisons.`);
  if(ambiguousSets)warnings.push(`${ambiguousSets} exercise records have ambiguous set order; excluded from first-set comparisons.`);
  if(valid.length>latest.size)warnings.push(`${valid.length-latest.size} duplicate workout records removed.`);
  return {workouts:[...latest.values()].sort((a,b)=>a.start.localeCompare(b.start)),templates,syncedAt:new Date().toISOString(),synthetic,warnings};
}
