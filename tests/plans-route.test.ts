import {describe,it,expect,vi,beforeEach,afterEach} from "vitest";
import {NextRequest} from "next/server";
import {defaultSettings,generatePlan,type PlanDraft} from "../lib/planner";
const f=vi.hoisted(()=>({changePlans:vi.fn()}));
vi.mock("../lib/server/store",()=>({...f,AuthError:class extends Error{}}));
vi.mock("../lib/server/hevy",()=>({HevyError:class extends Error{}}));
import {POST,DELETE} from "../app/api/plans/route";
const draft:PlanDraft={id:"test-plan",name:"Draft",settings:defaultSettings,days:generatePlan(defaultSettings),updatedAt:"2026-12-20T10:00:00.000Z"};
const req=(data:unknown=draft,origin="https://gym-dna.example",cookie=true)=>new NextRequest("https://gym-dna.example/api/plans",{method:"POST",headers:{origin,"Content-Type":"application/json",...(cookie?{cookie:"__Host-dna_session=session-test"}:{})},body:JSON.stringify(data)});
beforeEach(()=>{for(const [k,v] of Object.entries({APP_URL:"https://gym-dna.example",HEVY_CLIENT_ID:"test",HEVY_CLIENT_SECRET:"test",DATABASE_URL:"test",TOKEN_ENCRYPTION_KEY:"test",PRIVACY_OPERATOR:"test",PRIVACY_CONTACT:"test",PRIVACY_PROVIDERS:"test",PRIVACY_LEGAL_BASIS:"test"}))vi.stubEnv(k,v);f.changePlans.mockImplementation(async(_s,mutate)=>mutate([]));});
afterEach(()=>{vi.clearAllMocks();vi.unstubAllEnvs();});
describe("Plan Lab account-scoped API",()=>{
 it("blocks CSRF and unauthenticated requests",async()=>{expect((await POST(req(draft,"https://evil.example"))).status).toBe(403);expect((await POST(req(draft,"https://gym-dna.example",false))).status).toBe(401);expect(f.changePlans).not.toHaveBeenCalled();});
 it("rejects invalid and oversized plans before storage",async()=>{expect((await POST(req({...draft,days:[]}))).status).toBe(400);expect((await POST(req({...draft,extra:"x".repeat(30001)}))).status).toBe(413);expect(f.changePlans).not.toHaveBeenCalled();});
 it("validates and stores only plan fields, using signed-in session",async()=>{const r=await POST(req({...draft,extra:"discard"}));expect(r.status).toBe(200);const j=await r.json();expect(j.plans[0].name).toBe("Draft");expect(j.plans[0]).not.toHaveProperty("extra");expect(f.changePlans).toHaveBeenCalledWith("session-test",expect.any(Function));});
 it("edits own plan without duplicating and removes only selected draft",async()=>{const other={...draft,id:"other",name:"Other"};f.changePlans.mockImplementation(async(_s,mutate)=>mutate([draft,other]));const r=await POST(req({...draft,name:"Edited"}));expect((await r.json()).plans.map((p:PlanDraft)=>p.name)).toEqual(["Other","Edited"]);const d=await DELETE(new NextRequest("https://gym-dna.example/api/plans?id=test-plan",{method:"DELETE",headers:{origin:"https://gym-dna.example",cookie:"__Host-dna_session=session-test"}}));expect((await d.json()).plans).toEqual([other]);});
});
