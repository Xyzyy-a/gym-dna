import {beforeEach,afterEach,describe,it,expect,vi} from "vitest";
import {NextRequest} from "next/server";
import {GET,POST} from "../app/api/oauth/start/route";
import {GET as callback} from "../app/api/oauth/callback/route";
import {exchange} from "../lib/server/hevy";
import {connect} from "../lib/server/store";
vi.mock("../lib/server/hevy",async importOriginal=>({...await importOriginal<typeof import("../lib/server/hevy")>(),exchange:vi.fn()}));
vi.mock("../lib/server/store",async importOriginal=>({...await importOriginal<typeof import("../lib/server/store")>(),connect:vi.fn()}));
import {CONSENT_VERSION,isCurrentConsentState} from "../lib/consent";
import {randomToken} from "../lib/server/security";
const origin="https://gym-dna.example";
const stateCookie="__Host-dna_state";
beforeEach(()=>{
 for(const [k,v] of Object.entries({APP_URL:origin,HEVY_CLIENT_ID:"test-client",HEVY_CLIENT_SECRET:"test-secret",DATABASE_URL:"postgresql://test",TOKEN_ENCRYPTION_KEY:Buffer.alloc(32,7).toString("base64"),PRIVACY_OPERATOR:"test",PRIVACY_CONTACT:"test@example.com",PRIVACY_PROVIDERS:"test",PRIVACY_LEGAL_BASIS:"test"}))vi.stubEnv(k,v);
});
afterEach(()=>{vi.clearAllMocks();vi.unstubAllEnvs();});
function request(data:Record<string,string>,from=origin){
 return new NextRequest(origin+"/api/oauth/start",{method:"POST",headers:{origin:from,"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams(data).toString()});
}
describe("explicit consent before OAuth",()=>{
 it("a direct GET is not an authorization request",async()=>{
  const r=await GET();expect(r.status).toBe(303);expect(r.headers.get("location")).toBe(origin+"/connect");expect(r.cookies.get(stateCookie)).toBeUndefined();
 });
 it("blocks missing, invalid, old and cross-origin consent",async()=>{
  for(const body of ([{},{consent:"no",consent_version:CONSENT_VERSION},{consent:"yes",consent_version:"old"}] as Record<string,string>[])){
   const r=await POST(request(body));expect(r.status).toBe(400);expect(r.cookies.get(stateCookie)).toBeUndefined();
  }
  expect((await POST(request({consent:"yes",consent_version:CONSENT_VERSION},"https://example.org"))).status).toBe(403);
  expect((await POST(request({consent:"yes",consent_version:CONSENT_VERSION},"null"))).status).toBe(403);
  expect(isCurrentConsentState(randomToken())).toBe(false);
 });
 it("rejects a callback carrying old or mismatching consent state before exchanging its code",async()=>{
  for(const [cookie,state] of [[randomToken(),randomToken()], [randomToken()+"."+CONSENT_VERSION,randomToken()+"."+CONSENT_VERSION]]){
   const u=new URL(origin+"/api/oauth/callback");u.searchParams.set("state",state);u.searchParams.set("code","dummy");
   const r=await callback(new NextRequest(u,{headers:{cookie:stateCookie+"="+cookie}}));
   expect(r.headers.get("location")).toBe(origin+"/?connection=cancelled");
  }
  expect(exchange).not.toHaveBeenCalled();expect(connect).not.toHaveBeenCalled();
 });
 it("accepts a matching current-state callback and starts a session",async()=>{
  const state=randomToken()+"."+CONSENT_VERSION;
  const grant={userId:"test-user",access:"test-access",refresh:"test-refresh",expiresAt:Date.now()+3600000};
  vi.mocked(exchange).mockResolvedValueOnce(grant);vi.mocked(connect).mockResolvedValueOnce("test-session");
  const u=new URL(origin+"/api/oauth/callback");u.searchParams.set("state",state);u.searchParams.set("code","dummy");
  const r=await callback(new NextRequest(u,{headers:{cookie:stateCookie+"="+state}}));
  expect(r.headers.get("location")).toBe(origin+"/?connection=success");
  expect(exchange).toHaveBeenCalledWith("authorization_code","dummy");expect(connect).toHaveBeenCalledWith(grant);
  expect(r.cookies.get("__Host-dna_session")?.value).toBe("test-session");
  expect(r.cookies.get(stateCookie)?.value).toBe("");
 });
 it("redirects only explicit current consent as GET to Hevy with a transient state cookie",async()=>{
  const r=await POST(request({consent:"yes",consent_version:CONSENT_VERSION}));
  expect(r.status).toBe(303);const url=new URL(r.headers.get("location")!);
  expect(url.origin).toBe("https://hevy.com");const state=url.searchParams.get("state");
  expect(isCurrentConsentState(state)).toBe(true);
  expect(r.cookies.get(stateCookie)?.value).toBe(state);
  expect(r.headers.get("set-cookie")).toContain("HttpOnly");
  expect(r.headers.get("set-cookie")).toContain("Secure");
 });
});
