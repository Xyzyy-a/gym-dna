import {translate,type Language} from "./i18n";
/** Original, deterministic training-plan drafts for healthy adults; not a medical prescription. */
export const PLAN_GOALS=["strength","hypertrophy","general"] as const;
export const PLAN_LEVELS=["beginner","intermediate"] as const;
export const EQUIPMENT_PROFILES=["gym","dumbbells","bands","bodyweight"] as const;
export const PRIORITIES=["balanced","upper","lower"] as const;
export type PlanGoal=typeof PLAN_GOALS[number];
export type PlanLevel=typeof PLAN_LEVELS[number];
export type EquipmentProfile=typeof EQUIPMENT_PROFILES[number];
export type Priority=typeof PRIORITIES[number];
export type Pattern="squat"|"hinge"|"horizontal_push"|"horizontal_pull"|"vertical_push"|"vertical_pull"|"core"|"calves"|"arms";
export type Movement={id:string;name:string;pattern:Pattern;muscle:string;equipment:EquipmentProfile[];beginner:boolean;cue:string;limited?:boolean};
const m=(id:string,name:string,pattern:Pattern,muscle:string,equipment:EquipmentProfile[],cue:string,beginner=true,limited=false):Movement=>({id,name,pattern,muscle,equipment,beginner,cue,limited});
export const MOVEMENTS:Movement[]=[
 m("leg_press","Leg press","squat","quadriceps",["gym"],"Use a comfortable range; keep the pelvis supported."),
 m("goblet_squat","Goblet squat","squat","quadriceps",["gym","dumbbells"],"Keep control and use a comfortable squat depth."),
 m("body_squat","Bodyweight squat","squat","quadriceps",["bodyweight","bands"],"Choose a comfortable depth; use support if needed."),
 m("split_squat","Supported split squat","squat","quadriceps",["gym","dumbbells","bands","bodyweight"],"Use stable support for balance when needed."),
 m("barbell_squat","Barbell squat","squat","quadriceps",["gym"],"Use appropriate safeties and familiar technique.",false),
 m("db_rdl","Dumbbell Romanian deadlift","hinge","hamstrings",["gym","dumbbells"],"Hinge at the hips; move only through a controlled range."),
 m("leg_curl","Seated leg curl","hinge","hamstrings",["gym"],"Adjust the machine to your body; avoid forcing range."),
 m("glute_bridge","Glute bridge","hinge","glutes",["bands","bodyweight","dumbbells","gym"],"Control the movement and avoid overextending the lower back."),
 m("band_hinge","Band hip hinge","hinge","hamstrings",["bands"],"Check the band and keep tension controlled."),
 m("barbell_rdl","Barbell Romanian deadlift","hinge","hamstrings",["gym"],"Use a familiar hinge and controlled load.",false),
 m("chest_press","Machine chest press","horizontal_push","chest",["gym"],"Adjust the seat and press with controlled technique."),
 m("db_floor_press","Dumbbell floor press","horizontal_push","chest",["gym","dumbbells"],"Control the descent; keep wrists comfortable."),
 m("push_up","Push-up","horizontal_push","chest",["gym","bodyweight","bands","dumbbells"],"Choose a wall, incline or floor variation appropriate to your ability."),
 m("bench_press","Barbell bench press","horizontal_push","chest",["gym"],"Use appropriate safeties or a spotter; avoid max attempts.",false),
 m("machine_row","Seated cable row","horizontal_pull","upper_back",["gym"],"Keep the torso controlled and pull through a comfortable range."),
 m("db_row","Supported dumbbell row","horizontal_pull","upper_back",["gym","dumbbells"],"Use stable support; avoid twisting under load."),
 m("band_row","Seated band row","horizontal_pull","upper_back",["bands"],"Inspect the band; use its intended setup and avoid recoil."),
 m("prone_w","Prone W raise","horizontal_pull","upper_back",["bodyweight"],"Gentle shoulder-blade movement on the floor; not equivalent to a loaded row.",true,true),
 m("shoulder_press","Machine shoulder press","vertical_push","shoulders",["gym"],"Use a comfortable grip and range; do not force overhead motion."),
 m("db_press","Dumbbell shoulder press","vertical_push","shoulders",["gym","dumbbells"],"Use a comfortable range and controllable dumbbells."),
 m("band_press","Band overhead press","vertical_push","shoulders",["bands"],"Use a band designed for this exercise and a controlled setup."),
 m("wall_slide","Wall slide","vertical_push","shoulders",["bodyweight"],"Move slowly through a comfortable range; mobility/activation, not a loaded press.",true,true),
 m("lat_pulldown","Lat pulldown","vertical_pull","lats",["gym"],"Use a comfortable grip and avoid pulling behind the neck."),
 m("assisted_pullup","Assisted pull-up machine","vertical_pull","lats",["gym"],"Adjust assistance so movement is controlled."),
 m("prone_pull","Prone overhead pull","vertical_pull","upper_back",["bodyweight","dumbbells"],"Unloaded shoulder-blade motion; not equivalent to a loaded pull-down.",true,true),
 m("band_pulldown","Band pulldown (rated anchor)","vertical_pull","lats",["bands"],"Use only a manufacturer-approved, secure rated anchor; otherwise replace with controlled band row."),
 m("dead_bug","Dead bug","core","abdominals",["gym","dumbbells","bands","bodyweight"],"Breathe normally; keep movement controlled."),
 m("bird_dog","Bird dog","core","abdominals",["gym","dumbbells","bands","bodyweight"],"Use a stable base and avoid rotating."),
 m("calf_raise","Standing calf raise","calves","calves",["gym","dumbbells","bands","bodyweight"],"Use stable support; move through a comfortable range."),
 m("db_curl","Dumbbell curl","arms","biceps",["gym","dumbbells"],"Keep elbows comfortable and avoid swinging."),
 m("band_curl","Band curl","arms","biceps",["bands"],"Inspect the band and avoid recoil."),
 m("triceps_pushdown","Cable triceps pushdown","arms","triceps",["gym"],"Keep motion controlled; avoid forcing elbow extension."),
 m("close_pushup","Close-grip incline push-up","arms","triceps",["bodyweight","dumbbells","bands","gym"],"Use an appropriate incline and comfortable hand position.")
];
const byId=new Map(MOVEMENTS.map(x=>[x.id,x]));
export const movement=(id:string)=>byId.get(id);
export type PlanSettings={goal:PlanGoal;level:PlanLevel;equipment:EquipmentProfile;days:number;priority:Priority};
export type PlanItem={movementId:string;sets:number;minReps:number;maxReps:number;restSeconds:number;linkedTemplateId?:string};
export type PlanDay={name:string;items:PlanItem[]};
export type PlanDraft={id:string;name:string;settings:PlanSettings;days:PlanDay[];updatedAt:string};
export const defaultSettings:PlanSettings={goal:"hypertrophy",level:"beginner",equipment:"gym",days:3,priority:"balanced"};
export const goalInfo:Record<PlanGoal,{label:string;description:string;progression:string}> ={
 strength:{label:"Strength",description:"Prioritize familiar compound movements and controlled repetition quality; no max-testing.",progression:"When the full rep range is comfortable across comparable sessions, consider the smallest suitable load change within your normal program. Do not force heavier loads."},
 hypertrophy:{label:"Muscle development",description:"Use a balanced range of movements and repeatable work sets; no body-composition promises.",progression:"Track the same exercises at comfortable effort. If all sets reach the upper end with controlled technique, consider a small appropriate progression; change one variable at a time."},
 general:{label:"General fitness",description:"Practice the main movement patterns at a manageable workload.",progression:"Build consistency first. Keep the same manageable plan; increase difficulty only when the current work is comfortable and appropriate."}
};
const patterns:Pattern[]=["squat","hinge","horizontal_push","horizontal_pull","vertical_push","vertical_pull","core","calves","arms"];
export const patternLabel:Record<Pattern,string>={squat:"Knee-dominant",hinge:"Hip / posterior chain",horizontal_push:"Horizontal push",horizontal_pull:"Horizontal pull",vertical_push:"Vertical push",vertical_pull:"Vertical pull",core:"Core",calves:"Calves",arms:"Arms"};
const fullA:Pattern[]=["squat","horizontal_push","horizontal_pull","hinge","vertical_push","core"];
const fullB:Pattern[]=["hinge","vertical_pull","horizontal_push","squat","horizontal_pull","calves"];
const fullC:Pattern[]=["squat","horizontal_pull","vertical_push","hinge","vertical_pull","core"];
const upperA:Pattern[]=["horizontal_push","horizontal_pull","vertical_pull","vertical_push","arms"];
const upperB:Pattern[]=["vertical_pull","vertical_push","horizontal_push","horizontal_pull","arms"];
const lowerA:Pattern[]=["squat","hinge","calves","core"];
const lowerB:Pattern[]=["hinge","squat","calves","core"];
const accessory:Pattern[]=["horizontal_pull","horizontal_push","core"]; // lighter technique day, not required for beginners
export function maxDays(level:PlanLevel){return level==="beginner"?3:5;}
function allowedSettings(s:PlanSettings){return PLAN_GOALS.includes(s.goal)&&PLAN_LEVELS.includes(s.level)&&EQUIPMENT_PROFILES.includes(s.equipment)&&PRIORITIES.includes(s.priority)&&Number.isInteger(s.days)&&s.days>=2&&s.days<=maxDays(s.level);}
export function availableMovements(s:PlanSettings,pattern?:Pattern){return MOVEMENTS.filter(x=>x.equipment.includes(s.equipment)&&(s.level==="intermediate"||x.beginner)&&(!pattern||x.pattern===pattern));}
export function defaultItem(x:Movement,s:PlanSettings,light=false):PlanItem{
 const compound=["squat","hinge","horizontal_push","horizontal_pull","vertical_push","vertical_pull"].includes(x.pattern)&&!x.limited;
 const strength=s.goal==="strength"&&compound;
 const novice=s.level==="beginner";
 const sets=light?1:s.level==="beginner"?2:s.goal==="general"?2:compound?3:2;
 return {movementId:x.id,sets,minReps:strength?(novice?6:5):s.goal==="hypertrophy"&&!compound?10:8,maxReps:strength?(novice?10:8):s.goal==="hypertrophy"&&!compound?15:12,restSeconds:strength?180:compound?120:90};
}
export function generatePlan(s:PlanSettings):PlanDay[]{
 if(!allowedSettings(s))throw Error("Unsupported plan settings.");
 const week=s.days===2?[{name:"Full body A",patterns:fullA},{name:"Full body B",patterns:[...fullB,"vertical_push"] as Pattern[]}]:s.days===3?[{name:"Full body A",patterns:fullA},{name:"Full body B",patterns:fullB},{name:"Full body C",patterns:fullC}]:[{name:"Upper A",patterns:upperA},{name:"Lower A",patterns:lowerA},{name:"Upper B",patterns:upperB},{name:"Lower B",patterns:lowerB},...(s.days===5?[{name:"Optional technique",patterns:accessory}]:[])];
 const count=new Map<Pattern,number>();
 const upper=(p:Pattern)=>["horizontal_push","horizontal_pull","vertical_push","vertical_pull","arms"].includes(p);
 return week.map((d,i)=>{
  const sorted=[...d.patterns];if(s.priority!=="balanced")sorted.sort((a,b)=>Number(s.priority==="upper"?upper(b):!upper(b))-Number(s.priority==="upper"?upper(a):!upper(a)));
  return {name:d.name,items:sorted.map(p=>{
   let candidates=availableMovements(s,p);
   // Strength intermediates with gym access can use familiar barbell variations; no automatic load.
   if(s.goal==="strength"&&s.level==="intermediate"&&s.equipment==="gym")candidates=[...candidates].sort((a,b)=>Number(b.id.startsWith("barbell")||b.id==="bench_press")-Number(a.id.startsWith("barbell")||a.id==="bench_press"));
   // Avoid assuming an anchor when selecting band exercises. A rated-anchor pulldown is an optional manual edit only.
   if(s.equipment==="bands"&&p==="vertical_pull")candidates=availableMovements(s,"horizontal_pull");
   const index=count.get(p)??0;count.set(p,index+1);
   const usable=candidates; // deterministic list, variation across sessions
   const x=usable[s.goal==="strength"&&s.level==="intermediate"&&["squat","hinge","horizontal_push","horizontal_pull","vertical_push","vertical_pull"].includes(p)?0:index%usable.length];
   if(!x)throw Error("No suitable exercise for movement pattern.");
   return defaultItem(x,s,s.days===5&&i===4);
  }).filter((item,i,all)=>all.findIndex(x=>x.movementId===item.movementId)===i)};
 });
}
const int=(x:unknown,min:number,max:number):x is number=>typeof x==="number"&&Number.isInteger(x)&&x>=min&&x<=max;
const safeText=(x:unknown,max:number):x is string=>typeof x==="string"&&x.trim().length>0&&x.length<=max;
export function parsePlan(value:unknown):PlanDraft|null{
 if(!value||typeof value!=="object")return null;
 const x=value as Record<string,unknown>,settings=x.settings as PlanSettings;
 if(!settings||typeof settings!=="object"||!allowedSettings(settings)||!safeText(x.id,80)||!safeText(x.name,100)||!Array.isArray(x.days)||x.days.length!==settings.days||typeof x.updatedAt!=="string"||!Number.isFinite(Date.parse(x.updatedAt)))return null;
 const cfg={goal:settings.goal,level:settings.level,equipment:settings.equipment,days:settings.days,priority:settings.priority};
 const allowed=new Set(availableMovements(cfg).map(m=>m.id));const days:PlanDay[]=[];
 for(const raw of x.days){
  if(!raw||typeof raw!=="object"||!safeText(raw.name,60)||!Array.isArray(raw.items)||raw.items.length<1||raw.items.length>9)return null;
  const items:PlanItem[]=[];
  for(const a of raw.items){if(!a||typeof a!=="object"||!allowed.has(a.movementId)||items.some(i=>i.movementId===a.movementId)||!int(a.sets,1,cfg.level==="beginner"?3:4)||!int(a.minReps,5,20)||!int(a.maxReps,a.minReps,20)||!int(a.restSeconds,60,300)||!(a.linkedTemplateId===undefined||safeText(a.linkedTemplateId,100)))return null;
   items.push({movementId:a.movementId,sets:a.sets,minReps:a.minReps,maxReps:a.maxReps,restSeconds:a.restSeconds,...(a.linkedTemplateId?{linkedTemplateId:a.linkedTemplateId}:{})});
  }
  if(items.reduce((n,a)=>n+a.sets,0)>(cfg.level==="beginner"?18:24))return null;
  days.push({name:raw.name.trim(),items});
 }
 if(days.reduce((n,d)=>n+d.items.reduce((z,a)=>z+a.sets,0),0)>(cfg.level==="beginner"?45:80))return null;
 return {id:x.id,name:x.name.trim(),settings:cfg,days,updatedAt:new Date(x.updatedAt).toISOString()};
}
export function auditPlan(days:PlanDay[]){
 const byPattern=new Map<Pattern,{sets:number;days:Set<number>;limited:boolean}>(),byMuscle=new Map<string,number>();let totalSets=0,limited=false;
 days.forEach((day,i)=>day.items.forEach(item=>{const x=movement(item.movementId);if(!x)return;const sets=Number.isFinite(item.sets)&&item.sets>0?item.sets:0;totalSets+=sets;const r=byPattern.get(x.pattern)??{sets:0,days:new Set<number>(),limited:true};r.sets+=sets;r.days.add(i);r.limited=r.limited&&Boolean(x.limited);byPattern.set(x.pattern,r);byMuscle.set(x.muscle,(byMuscle.get(x.muscle)??0)+sets);limited=limited||Boolean(x.limited);}));
 const rows=patterns.map(pattern=>({pattern,title:patternLabel[pattern],sets:byPattern.get(pattern)?.sets??0,days:byPattern.get(pattern)?.days.size??0,limited:byPattern.get(pattern)?.limited??false}));
 const missing=rows.filter(r=>["squat","hinge","horizontal_push","horizontal_pull","vertical_push","vertical_pull"].includes(r.pattern)&&(r.sets===0||r.limited));
 return {totalSets,rows,missing,limited,muscles:[...byMuscle].map(([muscle,sets])=>({muscle,sets})).sort((a,b)=>b.sets-a.sets||a.muscle.localeCompare(b.muscle))};
}
// Safe, structured context for future approval-gated model integration; never auto-send.
export function planContext(plan:PlanDraft){const a=auditPlan(plan.days);return {goal:plan.settings.goal,experience:plan.settings.level,equipment:plan.settings.equipment,days:plan.settings.days,priority:plan.settings.priority,weeklySetCount:a.totalSets,patterns:a.rows.map(r=>({pattern:r.pattern,plannedSets:r.sets,plannedDays:r.days,limited:r.limited})),missingPatterns:a.missing.map(r=>r.pattern),sessions:plan.days.map((d,index)=>({day:index+1,items:d.items.map(i=>({catalogId:i.movementId,pattern:movement(i.movementId)?.pattern??null,sets:i.sets,minReps:i.minReps,maxReps:i.maxReps,restSeconds:i.restSeconds}))}))};}
export function planText(plan:PlanDraft,language:Language="en"):string{
 const t=(s:string)=>translate(language,s);
 return [t("GYM DNA — Plan Lab draft"),plan.name,`${t(goalInfo[plan.settings.goal].label)} · ${t(plan.settings.level)} · ${plan.settings.days} ${t("days per week")}`,t("Starter draft for healthy adults; adapt to ability, equipment and goals. No prescribed load or max testing."),"",...plan.days.flatMap((day,i)=>[`${t("Day")} ${i+1}: ${day.name}`,...day.items.map((item,k)=>`${k+1}. ${t(movement(item.movementId)?.name??"Unknown movement")} — ${item.sets} × ${item.minReps}–${item.maxReps} ${t("reps")}; ${t("rest")} ${item.restSeconds}s`),t("")]),t(goalInfo[plan.settings.goal].progression),t("Created in GYM DNA; this file does not create or modify any Hevy routine.")].join("\n");
}
