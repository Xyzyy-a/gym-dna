import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {NextRequest} from "next/server";
import {GET} from "../app/api/status/route";
import {identity,AuthError} from "../lib/server/store";
vi.mock("../lib/server/store",async original=>({...await original<typeof import("../lib/server/store")>(),identity:vi.fn()}));
beforeEach(()=>{for(const [k,v] of Object.entries({APP_URL:"https://gym-dna.example",HEVY_CLIENT_ID:"test",HEVY_CLIENT_SECRET:"test",DATABASE_URL:"postgresql://test",TOKEN_ENCRYPTION_KEY:Buffer.alloc(32).toString("base64"),PRIVACY_OPERATOR:"test",PRIVACY_CONTACT:"test",PRIVACY_PROVIDERS:"test",PRIVACY_LEGAL_BASIS:"test"}))vi.stubEnv(k,v);});
afterEach(()=>{vi.clearAllMocks();vi.unstubAllEnvs();});
const req=()=>new NextRequest("https://gym-dna.example/api/status",{headers:{cookie:"__Host-dna_session=dummy"}});
it("distinguishes infrastructure failure from ended authorization without leaking error details",async()=>{
 vi.mocked(identity).mockRejectedValueOnce(new Error("private database error"));
 const res=await GET(req());
 expect(res.status).toBe(503);expect(await res.text()).not.toContain("private database error");
 expect(res.headers.get("set-cookie")).toBeNull();expect(res.headers.get("cache-control")).toContain("no-store");
});
it("reports a missing session as disconnected",async()=>{
 vi.mocked(identity).mockRejectedValueOnce(new AuthError());
 const res=await GET(req());expect(res.status).toBe(200);expect(await res.json()).toEqual({configured:true,connected:false});
});
