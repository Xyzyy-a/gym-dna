import {describe,it,expect,vi,beforeEach,afterEach} from "vitest";
import {NextRequest} from "next/server";
import {plateauDemoData} from "../lib/demo";
const f=vi.hoisted(()=>({identity:vi.fn(),authorized:vi.fn(),readExperiments:vi.fn(),reserveAiRequest:vi.fn(),fetchDataset:vi.fn()}));
vi.mock("../lib/server/store",()=>({...f,AuthError:class extends Error{}}));
vi.mock("../lib/server/hevy",()=>({fetchDataset:f.fetchDataset,HevyError:class extends Error{}}));
import {POST} from "../app/api/coach/route";
const body={topic:"progress",goal:"strength",targetId:"bench",consent:true};
const req=(data:unknown=body,origin="https://gym-dna.example",cookie=true)=>new NextRequest("https://gym-dna.example/api/coach",{method:"POST",headers:{origin,"Content-Type":"application/json",...(cookie?{cookie:"__Host-dna_session=session-test"}:{})},body:JSON.stringify(data)});
beforeEach(()=>{
 for(const [k,v] of Object.entries({APP_URL:"https://gym-dna.example",HEVY_CLIENT_ID:"test",HEVY_CLIENT_SECRET:"test",DATABASE_URL:"test",TOKEN_ENCRYPTION_KEY:"test",PRIVACY_OPERATOR:"test",PRIVACY_CONTACT:"test",PRIVACY_PROVIDERS:"test",PRIVACY_LEGAL_BASIS:"test",AI_HEVY_APPROVED:"true",AI_ZERO_RETENTION_VERIFIED:"true",OPENAI_API_KEY:"fake-key",OPENAI_MODEL:"test-model",AI_RETENTION_NOTICE:"test verified"}))vi.stubEnv(k,v);
 f.identity.mockResolvedValue({username:"private"});f.authorized.mockImplementation(async(_s,fn)=>fn("private-access"));f.readExperiments.mockResolvedValue([]);f.reserveAiRequest.mockResolvedValue(true);f.fetchDataset.mockResolvedValue({...plateauDemoData,synthetic:false});
 vi.stubGlobal("fetch",vi.fn(async()=>new Response(JSON.stringify({status:"completed",output:[{type:"message",content:[{type:"output_text",text:'{"indexes":[0]}'}]}]}))));
});
afterEach(()=>{vi.clearAllMocks();vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe("approved AI request flow",()=>{
 it("returns disabled before authentication, without sending to provider",async()=>{vi.stubEnv("AI_HEVY_APPROVED","false");expect((await POST(req())).status).toBe(503);expect(fetch).not.toHaveBeenCalled();});
 it("rejects cross-origin, unauthenticated and nonconsensual requests",async()=>{expect((await POST(req(body,"https://evil.example"))).status).toBe(403);expect((await POST(req(body,"https://gym-dna.example",false))).status).toBe(401);expect((await POST(req({...body,consent:false}))).status).toBe(400);expect(fetch).not.toHaveBeenCalled();expect(f.fetchDataset).not.toHaveBeenCalled();});
 it("rejects oversized and invalid request",async()=>{expect((await POST(req({...body,extra:"x".repeat(2000)}))).status).toBe(413);expect((await POST(req({...body,topic:"bogus"}))).status).toBe(400);expect(fetch).not.toHaveBeenCalled();});
 it("enforces cooldown before requesting data",async()=>{f.reserveAiRequest.mockResolvedValue(false);expect((await POST(req())).status).toBe(429);expect(f.fetchDataset).not.toHaveBeenCalled();expect(fetch).not.toHaveBeenCalled();});
 it("uses authenticated dataset, never accepts client-supplied evidence",async()=>{const r=await POST(req({...body,cards:[{title:"invented"}]}));const j=await r.json();expect(r.status).toBe(200);expect(j.mode).toBe("model");expect(j.cards[0].title).toBe("Bench Press · Possible plateau");expect(f.authorized).toHaveBeenCalledWith("session-test",expect.any(Function));expect(JSON.stringify(vi.mocked(fetch).mock.calls)).not.toContain("private-access");expect(JSON.stringify(vi.mocked(fetch).mock.calls)).not.toContain("invented");});
 it("returns verified local cards when provider fails or invents index",async()=>{vi.stubGlobal("fetch",vi.fn(async()=>new Response("",{status:429})));const j=await (await POST(req())).json();expect(j.mode).toBe("local");expect(j.cards[0].title).toContain("Possible plateau");});
 it("returns a clear no-evidence result with no provider call",async()=>{const j=await (await POST(req({...body,topic:"order"}))).json();expect(j.mode).toBe("local");expect(j.cards).toEqual([]);expect(fetch).not.toHaveBeenCalled();});
 it("rejects exercise not in current authorized history",async()=>{expect((await POST(req({...body,targetId:"unknown-foreign-id"}))).status).toBe(400);expect(fetch).not.toHaveBeenCalled();});
});
