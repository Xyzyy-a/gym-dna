import {describe,it,expect} from "vitest";
import {PLAN_GOALS,PLAN_LEVELS,EQUIPMENT_PROFILES,PRIORITIES,maxDays,defaultSettings,generatePlan,availableMovements,parsePlan,auditPlan,planContext,planText,movement,type PlanSettings} from "../lib/planner";
const make=(settings:PlanSettings=defaultSettings)=>({id:"test-plan",name:"Draft",settings,days:generatePlan(settings),updatedAt:"2026-12-20T10:00:00.000Z"});
describe("Plan Lab generation",()=>{
 const cases=PLAN_GOALS.flatMap(goal=>PLAN_LEVELS.flatMap(level=>EQUIPMENT_PROFILES.flatMap(equipment=>PRIORITIES.flatMap(priority=>Array.from({length:maxDays(level)-1},(_,i)=>({goal,level,equipment,priority,days:i+2}))))));
 it.each(cases)("$goal/$level/$equipment/$priority/$days days — valid, bounded, equipment-compatible",s=>{
 const p=make(s);expect(parsePlan(p)).toEqual(p);expect(p.days).toHaveLength(s.days);
 for(const d of p.days){expect(d.items.length).toBeGreaterThan(0);expect(new Set(d.items.map(i=>i.movementId)).size).toBe(d.items.length);expect(d.items.every(i=>availableMovements(s).some(m=>m.id===i.movementId))).toBe(true);}
 expect(generatePlan(s)).toEqual(p.days);
 });
 it("keeps novice plans moderate and excludes advanced barbell movements",()=>{const p=make();expect(p.days.flatMap(d=>d.items).every(x=>x.sets<=3&&movement(x.movementId)?.beginner)).toBe(true);expect(()=>generatePlan({...defaultSettings,days:5})).toThrow();});
 it("strength focus for intermediate gym uses familiar lower-rep options without prescribing a load",()=>{const p=make({...defaultSettings,level:"intermediate",goal:"strength",days:4});const items=p.days.flatMap(d=>d.items);expect(items.some(i=>i.movementId==="bench_press"&&i.minReps===5)).toBe(true);expect(JSON.stringify(items)).not.toContain("weightKg");});
 it("bodyweight and band plans expose missing or limited loaded pull patterns",()=>{for(const equipment of ["bodyweight","bands","dumbbells"] as const){const a=auditPlan(make({...defaultSettings,equipment}).days);expect(a.missing.some(x=>x.pattern==="vertical_pull")).toBe(true);}});
 it("does not automatically assume an anchor for bands",()=>{expect(make({...defaultSettings,equipment:"bands"}).days.flatMap(d=>d.items).some(i=>i.movementId==="band_pulldown")).toBe(false);});
 it("fifth session is light practice",()=>{const p=make({...defaultSettings,level:"intermediate",days:5});expect(p.days[4].name).toContain("Optional");expect(p.days[4].items.every(i=>i.sets===1)).toBe(true);});
 it("prioritizes upper versus lower compound orders differently",()=>{const up=make({...defaultSettings,priority:"upper"}),low=make({...defaultSettings,priority:"lower"});expect(up.days[0].items[0].movementId).not.toBe(low.days[0].items[0].movementId);});
 it("audit exactly counts planned sets and distinct days",()=>{const p=make();const a=auditPlan(p.days);expect(a.totalSets).toBe(p.days.flatMap(d=>d.items).reduce((n,i)=>n+i.sets,0));expect(a.rows.reduce((n,r)=>n+r.sets,0)).toBe(a.totalSets);expect(a.rows.every(r=>r.days<=p.days.length)).toBe(true);expect(auditPlan([]).missing).toHaveLength(6);});
 it("future AI context excludes names and linked template identifiers; export excludes identifiers",()=>{const p=make();p.name="Private name";p.days[0].items[0].linkedTemplateId="secret-link";const context=JSON.stringify(planContext(p));expect(context).not.toContain("Private name");expect(context).not.toContain("secret-link");expect(planContext(p).sessions[0].items[0].catalogId).toBe(p.days[0].items[0].movementId);expect(planText(p)).toContain("Private name");expect(planText(p)).not.toContain("secret-link");});
});
describe("Plan draft validation",()=>{
 it("rejects malformed, unsupported and invalid plans",()=>{for(const x of [null,{},[],{...make(),settings:{...defaultSettings,days:8}},{...make(),settings:{...defaultSettings,equipment:"unknown"}},{...make(),name:""},{...make(),id:""},{...make(),updatedAt:"invalid"}])expect(parsePlan(x)).toBeNull();});
 it("rejects inappropriate equipment, duplicate movements, invalid reps, sets, rest and links",()=>{for(const patch of [{movementId:"barbell_squat"},{movementId:"missing"},{sets:0},{sets:8},{sets:1.5},{minReps:15,maxReps:5},{minReps:1},{maxReps:99},{restSeconds:0},{linkedTemplateId:"x".repeat(101)}]){const p=make();Object.assign(p.days[0].items[0],patch);expect(parsePlan(p)).toBeNull();}const p=make();p.days[0].items.push({...p.days[0].items[0]});expect(parsePlan(p)).toBeNull();});
 it("rejects too many sets or empty session",()=>{const p=make();p.days[0].items=[];expect(parsePlan(p)).toBeNull();const q=make();for(const d of q.days)for(const item of d.items)item.sets=3;expect(parsePlan(q)).toBeNull();});
 it("strips unexpected client fields",()=>{const p=make();const q=parsePlan({...p,secret:"untrusted",settings:{...p.settings,other:"untrusted"}});expect(q).not.toHaveProperty("secret");expect(q?.settings).not.toHaveProperty("other");});
 it("handles editing an empty numeric field without NaN audit",()=>{const p=make();p.days[0].items[0].sets=NaN;expect(parsePlan(p)).toBeNull();expect(Number.isFinite(auditPlan(p.days).totalSets)).toBe(true);});
});
