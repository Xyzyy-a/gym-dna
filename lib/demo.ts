import {normalizeDataset} from "./normalize";
import type {Experiment} from "./types";
const template=(id:string,title:string,muscle:string,equipment="barbell")=>({id,title,type:"weight_reps",primary_muscle_group:muscle,secondary_muscle_groups:[],equipment});
export const rawDemoTemplates=[
 template("bench","Bench Press","chest"),template("triceps","Triceps Pushdown","triceps","machine"),template("incline","Incline Dumbbell Press","chest","dumbbell"),
 template("squat","Barbell Squat","quadriceps"),template("rdl","Romanian Deadlift","hamstrings"),template("legpress","Leg Press","quadriceps","machine"),
 template("row","Barbell Row","upper_back"),template("curl","Biceps Curl","biceps","dumbbell"),template("pulldown","Lat Pulldown","lats","machine")
];
const titleFor=(id:string)=>rawDemoTemplates.find(t=>t.id===id)!.title;
const set=(index:number,weight_kg:number,reps:number,type="normal",rpe:number|null=8)=>({index,weight_kg,reps,type,rpe});
const ex=(id:string,index:number,weight:number,reps=5,rpe:number|null=8)=>({exercise_template_id:id,title:titleFor(id),index,superset_id:null,sets:[set(0,Math.round(weight*.55/2.5)*2.5,8,"warmup",null),set(1,weight,reps,"normal",rpe),set(2,weight,reps,"normal",rpe),set(3,weight-2.5,reps,"normal",rpe)]});
const base=Date.UTC(2026,6,30,17),hour=3600000;
export const rawDemoWorkouts=Array.from({length:56},(_,i)=>{
 const elapsed=i*60+(i%6===2?18:i%6===3?-6:0);
 const start=base+elapsed*hour;const sequence=i%4===0||i%4===3?"A":"B";const after=sequence==="B";
 const bench=97.5+Math.floor(i/8)*2.5-(after?5:0)-(i%8>=4?2.5:0)+(i%7===4?2.5:0);
 const squat=125+Math.floor(i/9)*2.5-(after?7.5:0)+(i%5===3?2.5:0);
 const row=72.5+Math.floor(i/10)*2.5-(after?2.5:0);
 const build=(kind:string,offset:number,target:string,factor:string,extra:string,w:number,f:number,x:number)=>{
   const extraBefore=kind==="push"&&i%8>=4;const ordered=[...(extraBefore?[extra]:[]),...(after?[factor]:[]),target,...(!after?[factor]:[]),...(!extraBefore?[extra]:[])];
   const date=new Date(start+offset*hour).toISOString(),end=new Date(start+(offset+1)*hour).toISOString();
   return {id:`demo-${kind}-${i}`,title:kind==="push"?"Push • Strength":kind==="legs"?"Lower • Strength":"Pull • Strength",start_time:date,end_time:end,updated_at:end,exercises:ordered.map((id,k)=>ex(id,k,id===target?w:id===factor?f:x,id===target?5:8,id===target?8:7.5))};
 };
 return [build("push",0,"bench","triceps","incline",bench,35,27.5),build("legs",19,"squat","rdl","legpress",squat,90,160),build("pull",39,"row","curl","pulldown",row,17.5,65)];
}).flat();
// Explicitly synthetic judging scenario. Three independent exercise mixes are
// designed to teach different outcomes (negative, small positive, near zero).
// These are raw generated sets, never overwritten Finding objects or user results.
// 69 of 93 Bench sessions fall in the main chronological sample, including a seed and 34 pairs.
const mainFactors=["incline","triceps","incline","row","incline","triceps","incline","row","incline","triceps","incline","row","incline","triceps","incline","row","incline","triceps","incline","row","incline","triceps","incline","row","incline","triceps","incline","incline","triceps","incline","incline","incline","incline","incline"];
const holdoutFactors=["incline","triceps","incline","row","incline","triceps","incline","incline","incline","triceps","triceps"];
const judgeStart=Date.UTC(2026,5,15,17);
const judgeWorkouts:typeof rawDemoWorkouts=[];
const counts:Record<string,number>={};
function pushJudge(factor:string,weight:number,variant:"A"|"B",reps=5){
 const i=judgeWorkouts.length,start=judgeStart+i*48*hour,end=start+hour;
 const order=factor==="solo"?["bench"]:factor==="triceps"?["incline",...(variant==="B"?["triceps","bench"]:["bench","triceps"])]:variant==="B"?[factor,"bench"]:["bench",factor];
 judgeWorkouts.push({id:"judge-bench-"+i,title:"Synthetic upper · "+factor,start_time:new Date(start).toISOString(),end_time:new Date(end).toISOString(),updated_at:new Date(end).toISOString(),exercises:order.map((id,k)=>ex(id,k,id==="bench"?weight:id==="row"?72.5:id==="incline"?27.5:35,id==="bench"?reps:8,8))});
}
function pairJudge(factor:string){
 const n=counts[factor]??0;counts[factor]=n+1;
 const control=100+(n%4)*2.5;
 const delta=factor==="incline"?-.048:factor==="triceps"?.012:-.005;
 const exposed=Math.round(control*(1+delta)*100)/100;
 // Alternate AB/BA to avoid making one variant always later.
 const reps=4+2*(n%3);
 if(n%2===0){pushJudge(factor,control,"A",reps);pushJudge(factor,exposed,"B",reps);}
 else{pushJudge(factor,exposed,"B",reps);pushJudge(factor,control,"A",reps);}
}
pushJudge("solo",100,"A"); // seed previous-workout gap, not an order observation
mainFactors.forEach(pairJudge);
pushJudge("solo",105,"A");
holdoutFactors.slice(0,-2).forEach(pairJudge);
pushJudge("solo",105,"A");
const experimentStart=judgeWorkouts.length;
pushJudge("triceps",110,"A");pushJudge("triceps",111.32,"B");
pushJudge("triceps",111.32,"B");pushJudge("triceps",110,"A");
export const demoData=normalizeDataset([...rawDemoWorkouts.filter(w=>!w.id.startsWith("demo-push")), ...judgeWorkouts],rawDemoTemplates,true);
export const demoExperiment:Experiment={id:"demo-exp",targetId:"bench",factorId:"triceps",name:"Does triceps first affect my bench?",createdAt:judgeWorkouts[experimentStart].start_time,sequence:["A","B","B","A","B","A","A","B"]};

// A second entirely generated scenario: fixed order and no RPE.
// Deliberately different from any real person's training history.
export const stableDemoData=normalizeDataset(rawDemoWorkouts.filter(w=>w.id.startsWith("demo-push")).slice(0,24).map((w,i)=>({
 ...w,id:`synthetic-fixed-${i}`,title:"Fixed routine • Synthetic",
 exercises:["bench","incline","triceps"].map((id,index)=>ex(id,index,id==="bench"?80+Math.floor(i/6)*2.5:id==="incline"?25:30,id==="bench"?5:8,null))
})),rawDemoTemplates,true);

// Third synthetic scenario: stable bench output, falling incline output, increasing triceps output.
export const plateauDemoData=normalizeDataset(rawDemoWorkouts.filter(w=>w.id.startsWith("demo-push")).slice(0,24).map((w,i)=>({
 ...w,id:`synthetic-coach-${i}`,title:"Coach case • Synthetic",
 exercises:["bench","incline","triceps"].map((id,index)=>ex(id,index,id==="bench"?90:id==="incline"?32.5-Math.floor(i/6)*2.5:25+Math.floor(i/6)*2.5,id==="bench"?5:8,8))
})),rawDemoTemplates,true);

// Sparse return-to-logging case: a 91-day gap and two recent sessions. Fully synthetic.
export const returnDemoData=normalizeDataset([0,5,10,15,106,111].map((day,i)=>{
 const start=Date.UTC(2026,7,30,17)+day*24*hour,end=start+hour;
 return {id:"synthetic-return-"+i,title:i<4?"Archived strength • Synthetic":"Return session • Synthetic",start_time:new Date(start).toISOString(),end_time:new Date(end).toISOString(),updated_at:new Date(end).toISOString(),exercises:["bench","incline","triceps"].map((id,index)=>ex(id,index,id==="bench"?[92.5,95,95,97.5,82.5,85][i]:id==="incline"?25:30,id==="bench"?5:8,8))};
}),rawDemoTemplates,true);
