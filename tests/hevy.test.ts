import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {exchange,fetchDataset,hevyGet,oauthURL,paginated} from "../lib/server/hevy";
import {decrypt,encrypt,hashSession,randomToken,verifyState,validOrigin} from "../lib/server/security";
import {rawDemoTemplates,rawDemoWorkouts} from "../lib/demo";
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}});
beforeEach(()=>{vi.stubEnv("APP_URL","https://gym-dna.example");vi.stubEnv("HEVY_CLIENT_ID","test-client");vi.stubEnv("HEVY_CLIENT_SECRET","test-secret");vi.stubEnv("TOKEN_ENCRYPTION_KEY",Buffer.alloc(32,7).toString("base64"));});
afterEach(()=>vi.unstubAllEnvs());
describe("OAuth and security",()=>{
 it("creates unguessable state, checks exact state and origin",()=>{const s=randomToken();expect(verifyState(s,s)).toBe(true);expect(verifyState(s,randomToken())).toBe(false);expect(verifyState(undefined,s)).toBe(false);const u=new URL(oauthURL(s));expect(u.origin).toBe("https://hevy.com");expect(u.searchParams.get("redirect_uri")).toBe("https://gym-dna.example/api/oauth/callback");expect(u.searchParams.has("client_secret")).toBe(false);expect(validOrigin(new Request("https://gym-dna.example",{headers:{origin:"https://evil.example"}}))).toBe(false);});
 it("encrypts tokens and prevents cross-account decryption",()=>{const payload={access:"private-access",refresh:"private-refresh"};const cipher=encrypt(payload,"tokens:user-A");expect(cipher).not.toContain("private");expect(decrypt(cipher,"tokens:user-A")).toEqual(payload);expect(()=>decrypt(cipher,"tokens:user-B")).toThrow();expect(hashSession("secret")).not.toContain("secret");expect(encrypt(payload,"tokens:user-A")).not.toBe(cipher);});
 it("exchanges code on server and rotates refresh token",async()=>{const fetcher=vi.fn(async(_url:unknown,init?:RequestInit)=>{const body=init?.body as URLSearchParams;expect(body.get("client_secret")).toBe("test-secret");return json({access_token:"new-access",refresh_token:body.get("grant_type")==="refresh_token"?"rotated":"initial",expires_in:3600,user_id:"u"});});const g=await exchange("authorization_code","code",fetcher as typeof fetch);expect(g.refresh).toBe("initial");expect(g.userId).toBe("u");const r=await exchange("refresh_token",g.refresh,fetcher as typeof fetch);expect(r.refresh).toBe("rotated");expect(r.expiresAt).toBeGreaterThan(Date.now());});
 it("handles denied or expired grant",async()=>{await expect(exchange("refresh_token","bad",async()=>json({error:"invalid_grant"},400))).rejects.toMatchObject({code:"invalid_grant"});});
 it("rejects endpoints outside allowlist and handles rate limits",async()=>{await expect(hevyGet("/v1/routines","secret")).rejects.toThrow("Endpoint not permitted");await expect(hevyGet("/v1/workouts","secret",async()=>json({},429))).rejects.toMatchObject({status:429,code:"rate_limited"});});
});
describe("synchronization",()=>{
 it("fetches every page and handles refresh snapshot edits/deletions without stale workouts",async()=>{let raw=[...rawDemoWorkouts.slice(0,12)];const mock=async(input:RequestInfo|URL,init?:RequestInit)=>{const u=new URL(String(input));expect((init?.headers as Record<string,string>).Authorization).toBe("Bearer access");if(u.pathname.endsWith("/count"))return json({workout_count:raw.length});if(u.pathname.endsWith("/exercise_templates"))return json({page_count:1,exercise_templates:rawDemoTemplates});const page=Number(u.searchParams.get("page"));return json({page_count:Math.ceil(raw.length/10),workouts:raw.slice((page-1)*10,page*10)});};const first=await fetchDataset("access",mock);expect(first.workouts.length).toBe(12);const deleted=raw[0].id;raw=raw.slice(1);raw[0]={...raw[0],title:"Updated workout"};const updated=await fetchDataset("access",mock);expect(updated.workouts).toHaveLength(11);expect(updated.workouts.some(w=>w.id===deleted)).toBe(false);expect(updated.workouts.some(w=>w.title==="Updated workout")).toBe(true);});
 it("rejects partial imports on pagination errors",async()=>{const mock=async(input:RequestInfo|URL)=>{const u=new URL(String(input));return Number(u.searchParams.get("page"))===1?json({page_count:2,workouts:[]}):json({},500);};await expect(paginated("/v1/workouts","workouts","access",mock)).rejects.toMatchObject({status:500});});
});
it("retries a short Retry-After once and respects long cooldowns",async()=>{
 const get=vi.fn().mockResolvedValueOnce(new Response("",{status:429,headers:{"retry-after":"0"}})).mockResolvedValueOnce(json({ok:true}));
 expect(await hevyGet("/v1/workouts","test",get)).toEqual({ok:true});
 expect(get).toHaveBeenCalledTimes(2);
 const slow=vi.fn().mockResolvedValue(new Response("",{status:429,headers:{"retry-after":"60"}}));
 await expect(hevyGet("/v1/workouts","test",slow)).rejects.toMatchObject({status:429});
 expect(slow).toHaveBeenCalledTimes(1);
});

it("never follows redirects carrying OAuth credentials or bearer tokens",async()=>{
 const fetcher=vi.fn(async(_input:unknown,init?:RequestInit)=>{
  expect(init?.redirect).toBe("error");
  throw new TypeError("redirect refused");
 });
 await expect(exchange("authorization_code","dummy",fetcher)).rejects.toThrow("redirect refused");
 await expect(hevyGet("/v1/workouts","dummy",fetcher)).rejects.toThrow("redirect refused");
 expect(fetcher).toHaveBeenCalledTimes(2);
});
it.each([null,{access_token:"",refresh_token:"x",expires_in:3600},{access_token:"x",refresh_token:" ",expires_in:3600},{access_token:"x",refresh_token:"y",expires_in:"Infinity"}])("rejects malformed token grant %#",async body=>{
 await expect(exchange("authorization_code","dummy",async()=>json(body))).rejects.toMatchObject({code:"invalid_token_response"});
});
