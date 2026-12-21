import {describe,it,expect} from "vitest";
import {experimentAudit} from "../lib/experiment-audit";
import {sessions} from "../lib/analytics";
import {demoData,demoExperiment} from "../lib/demo";
describe("honest experiment audit",()=>{
 const ss=sessions(demoData);
 it("keeps historical evidence outside a newly created experiment",()=>{const exp={...demoExperiment,createdAt:"2026-12-21T12:00:00Z"};const a=experimentAudit(exp,demoData,ss);expect(a.checked).toBe(0);expect(a.result.accepted).toHaveLength(0);expect(a.archive.pairs.length).toBeGreaterThan(0);expect(a.archive.pairs.every(p=>p.control.date<exp.createdAt&&p.exposed.date<exp.createdAt)).toBe(true);});
 it("distinguishes accepted results and unrelated workouts",()=>{const a=experimentAudit(demoExperiment,demoData,ss);expect(a.checked).toBeGreaterThan(a.targetCount);expect(a.result.accepted.length).toBe(a.rows.filter(w=>w.reason==="accepted"||w.reason==="paired").length);});
 it("explains an ineligible target record",()=>{const a=experimentAudit(demoExperiment,demoData,[]);expect(a.targetCount).toBeGreaterThan(0);expect(a.rows.every(w=>w.reason==="ineligible")).toBe(true);expect(a.archive.delta).toBeNull();});
 it("handles ambiguous order and absent related movements",()=>{const raw=ss.filter(s=>s.exerciseId===demoExperiment.targetId&&s.date>=demoExperiment.createdAt);const a=experimentAudit(demoExperiment,demoData,raw.map((s,i)=>i===0?{...s,orderKnown:false}:{...s,before:[],after:[]}));expect(a.rows.some(w=>w.reason==="order")).toBe(true);expect(a.rows.some(w=>w.reason==="factor")).toBe(true);expect(a.result.accepted).toEqual([]);});
});
