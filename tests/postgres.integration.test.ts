import {afterAll,afterEach,beforeAll,beforeEach,describe,expect,it,vi} from "vitest";
import {generatePlan,defaultSettings} from "../lib/planner";
import {CONSENT_VERSION} from "../lib/consent";
import {readFileSync} from "node:fs";
import {AuthError,authorized,cleanup,changeExperiments,connect,db,disconnect,identity,readExperiments,reserveAiRequest,readPlans,changePlans} from "../lib/server/store";
const enabled=Boolean(process.env.TEST_DATABASE_URL&&process.env.TEST_DATABASE_DISPOSABLE==="1");
describe.skipIf(!enabled)("Postgres integration (disposable database only)",()=>{
 beforeAll(async()=>{
  process.env.DATABASE_URL=process.env.TEST_DATABASE_URL;
  process.env.TOKEN_ENCRYPTION_KEY=Buffer.alloc(32,3).toString("base64");
  process.env.HEVY_CLIENT_ID="test";process.env.HEVY_CLIENT_SECRET="test-secret";
  await db().query("do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$;");
  await db().query(readFileSync(new URL("../db/schema.sql",import.meta.url),"utf8"));
 });
 beforeEach(async()=>{await db().query("truncate dna_connections cascade");});
 afterEach(()=>vi.unstubAllGlobals());
 afterAll(async()=>{await db().query("drop table if exists dna_sessions; drop table if exists dna_connections;");await db().end();});
 const grant=(id:string,expired=false)=>({userId:id,username:id,access:`access-${id}`,refresh:`refresh-${id}`,expiresAt:Date.now()+(expired?-1:3600000)});
 const fakeCount=()=>new Response(JSON.stringify({workout_count:0}),{status:200});
 it("records the consent receipt and erases it on withdrawal",async()=>{
  const session=await connect(grant("consent-user"));
  const r=await db().query("select consent_version,consented_at from dna_connections where hevy_user_id='consent-user'");
  expect(r.rows[0].consent_version).toBe(CONSENT_VERSION);
  expect(r.rows[0].consented_at).toBeInstanceOf(Date);
  await disconnect(session);
  expect((await db().query("select 1 from dna_connections where hevy_user_id='consent-user'")).rowCount).toBe(0);
 });
 it("isolates experiments and removes only the disconnected account",async()=>{
  vi.stubGlobal("fetch",vi.fn(async()=>fakeCount()));
  const a=await connect(grant("alice")),a2=await connect(grant("alice")),b=await connect(grant("bob"));
  await changeExperiments(a,()=>[{id:"x",name:"Private hypothesis",targetId:"bench",factorId:"triceps",createdAt:new Date().toISOString(),sequence:["A","B"]}]);
  expect((await readExperiments(a2))[0].name).toBe("Private hypothesis");
  expect(await readExperiments(b)).toEqual([]);
  await expect(identity("invalid")).rejects.toBeInstanceOf(AuthError);
  const rows=await db().query("select token_ciphertext,experiments_ciphertext from dna_connections where hevy_user_id='alice'");
  expect(rows.rows[0].token_ciphertext).not.toContain("access-alice");expect(rows.rows[0].experiments_ciphertext).not.toContain("Private hypothesis");
  await disconnect(a);
  await expect(identity(a2)).rejects.toBeInstanceOf(AuthError);
  expect(await identity(b)).toEqual({username:"bob"});
 });
 it("encrypts saved plans, isolates users, and erases linked drafts on disconnect",async()=>{
 vi.stubGlobal("fetch",vi.fn(async()=>fakeCount()));const a=await connect(grant("alice")),b=await connect(grant("bob"));
 const plan={id:"p",name:"Private plan",settings:defaultSettings,days:generatePlan(defaultSettings),updatedAt:"2026-12-20T10:00:00Z"};
 await changePlans(a,()=>[plan]);expect(await readPlans(a)).toEqual([plan]);expect(await readPlans(b)).toEqual([]);
 const r=await db().query("select plans_ciphertext from dna_connections where hevy_user_id='alice'");
 expect(r.rows[0].plans_ciphertext).not.toContain("Private plan");
 await disconnect(a);await expect(readPlans(a)).rejects.toBeInstanceOf(AuthError);expect(await readPlans(b)).toEqual([]);
 });
 it("enforces account-scoped AI cooldown across sessions and concurrent requests",async()=>{
 const a=await connect(grant("alice")),a2=await connect(grant("alice")),b=await connect(grant("bob"));
 const concurrent=await Promise.all([reserveAiRequest(a),reserveAiRequest(a2)]);
 expect(concurrent.filter(Boolean)).toHaveLength(1);
 expect(await reserveAiRequest(b)).toBe(true);
 await db().query("update dna_connections set last_ai_request_at=now()-interval '31 seconds' where hevy_user_id='alice'");
 expect(await reserveAiRequest(a2)).toBe(true);
 await disconnect(a);
 await expect(reserveAiRequest(a2)).rejects.toBeInstanceOf(AuthError);
 });
 it("serializes concurrent refresh and uses rotated access token",async()=>{
  const a=await connect(grant("alice",true));let refreshes=0;
  vi.stubGlobal("fetch",vi.fn(async(_input:unknown,init?:RequestInit)=>{refreshes++;expect((init?.body as URLSearchParams).get("refresh_token")).toBe("refresh-alice");await new Promise(r=>setTimeout(r,20));return new Response(JSON.stringify({access_token:"new-access",refresh_token:"new-refresh",expires_in:3600}),{status:200});}));
  const r=await Promise.all([authorized(a,t=>Promise.resolve(t)),authorized(a,t=>Promise.resolve(t))]);
  expect(r).toEqual(["new-access","new-access"]);expect(refreshes).toBe(1);
 });
 it("purges revoked credentials and sessions on invalid refresh grant",async()=>{
  const a=await connect(grant("alice",true));vi.stubGlobal("fetch",vi.fn(async()=>new Response(JSON.stringify({error:"invalid_grant"}),{status:400})));
  await expect(authorized(a,t=>Promise.resolve(t))).rejects.toBeInstanceOf(AuthError);
  await expect(identity(a)).rejects.toBeInstanceOf(AuthError);
  expect((await db().query("select * from dna_connections")).rowCount).toBe(0);
 });
 it("scheduled cleanup refreshes an early 401 rather than deleting a valid account",async()=>{
  const a=await connect(grant("alice"));let refreshes=0;
  vi.stubGlobal("fetch",vi.fn(async(input:unknown,init?:RequestInit)=>{
   if(String(input).endsWith("/api/token")){refreshes++;return Response.json({access_token:"rotated",refresh_token:"new-refresh",expires_in:3600});}
   return (init?.headers as Record<string,string>).Authorization==="Bearer rotated"?fakeCount():Response.json({}, {status:401});
  }));
  expect(await cleanup()).toEqual({checked:1});
  expect(refreshes).toBe(1);expect(await identity(a)).toEqual({username:"alice"});
 });
 it("scheduled cleanup deletes invalid grants but preserves temporarily unavailable accounts",async()=>{
  const a=await connect(grant("alice",true)),b=await connect(grant("bob",true));
  vi.stubGlobal("fetch",vi.fn(async(_input:unknown,init?:RequestInit)=>{
   const refresh=(init?.body as URLSearchParams).get("refresh_token");
   return refresh==="refresh-alice"?Response.json({error:"invalid_grant"},{status:400}):Response.json({}, {status:503});
  }));
  await cleanup();await expect(identity(a)).rejects.toBeInstanceOf(AuthError);
  expect(await identity(b)).toEqual({username:"bob"});
 });

});
