import {Pool,type PoolClient} from "pg";
import {databaseConfig} from "./database-config";
import {CONSENT_VERSION} from "@/lib/consent";
import {decrypt,encrypt,hashSession,randomToken} from "./security";
import {exchange,hevyGet,HevyError,type Grant,type Tokens} from "./hevy";
import type {Experiment} from "@/lib/types";
import type {PlanDraft} from "@/lib/planner";
export class AuthError extends Error{constructor(){super("not_connected");}}
let pool:Pool|undefined;
export function db(){if(!pool){if(!process.env.DATABASE_URL)throw Error("Database not configured");pool=new Pool({...databaseConfig(process.env.DATABASE_URL),max:3,connectionTimeoutMillis:10000,idleTimeoutMillis:10000});}return pool;}
type Connection={hevy_user_id:string;username:string;token_ciphertext:string;token_version:string;experiments_ciphertext:string|null;plans_ciphertext:string|null};
const tokenContext=(uid:string)=>`tokens:${uid}`;
const experimentContext=(uid:string)=>`experiments:${uid}`;
async function transaction<T>(fn:(client:PoolClient)=>Promise<T>){const c=await db().connect();try{await c.query("BEGIN");const v=await fn(c);await c.query("COMMIT");return v;}catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}}
async function sessionRow(c:PoolClient,session:string,lock=false):Promise<Connection>{
 const result=await c.query<Connection>(`select c.* from dna_connections c join dna_sessions s on s.hevy_user_id=c.hevy_user_id where s.session_hash=$1 and s.expires_at>now() ${lock?"for update of c":""}`,[hashSession(session)]);
 if(!result.rows[0])throw new AuthError();return result.rows[0];
}
export async function connect(grant:Grant){
 if(!grant.userId||grant.userId.length>200)throw Error("Missing Hevy identity");
 const uid=grant.userId,secret=randomToken(),version=randomToken();
 await transaction(async c=>{
  await c.query("insert into dna_connections (hevy_user_id,username,token_ciphertext,token_version,consent_version,consented_at) values ($1,$2,$3,$4,$5,now()) on conflict (hevy_user_id) do update set username=excluded.username,token_ciphertext=excluded.token_ciphertext,token_version=excluded.token_version,consent_version=excluded.consent_version,consented_at=excluded.consented_at,touched_at=now()",[uid,(grant.username??"Hevy user").slice(0,200),encrypt({access:grant.access,refresh:grant.refresh,expiresAt:grant.expiresAt},tokenContext(uid)),version,CONSENT_VERSION]);
  await c.query("delete from dna_sessions where hevy_user_id=$1 and expires_at<=now()",[uid]);
  await c.query("insert into dna_sessions (session_hash,hevy_user_id,expires_at) values ($1,$2,now()+interval '30 days')",[hashSession(secret),uid]);
 });
 return secret;
}
export async function identity(session:string){return transaction(async c=>{const row=await sessionRow(c,session);return {username:row.username};});}
// Lock the connection row during refresh; persist rotated credentials before subsequent reads.
async function access(session:string,failedAccess?:string){
 const result=await transaction(async c=>{
  const row=await sessionRow(c,session,true),uid=row.hevy_user_id;
  let tokens=decrypt<Tokens>(row.token_ciphertext,tokenContext(uid)),version=row.token_version;
  if(tokens.expiresAt<Date.now()+60000||(failedAccess&&tokens.access===failedAccess)){
   try{const t=await exchange("refresh_token",tokens.refresh);tokens={access:t.access,refresh:t.refresh,expiresAt:t.expiresAt};version=randomToken();await c.query("update dna_connections set token_ciphertext=$1,token_version=$2,touched_at=now() where hevy_user_id=$3",[encrypt(tokens,tokenContext(uid)),version,uid]);}
   catch(e){if(e instanceof HevyError&&e.code==="invalid_grant"){await c.query("delete from dna_connections where hevy_user_id=$1",[uid]);return null;}throw e;}
  }
  return {access:tokens.access,uid,version};
 });
 if(!result)throw new AuthError();return result;
}
export async function authorized<T>(session:string,fn:(token:string)=>Promise<T>):Promise<T>{
 let a=await access(session);
 try{return await fn(a.access);}catch(e){if(!(e instanceof HevyError)||e.status!==401)throw e;}
 a=await access(session,a.access);
 try{return await fn(a.access);}catch(e){if(e instanceof HevyError&&e.status===401){await db().query("delete from dna_connections where hevy_user_id=$1 and token_version=$2",[a.uid,a.version]);throw new AuthError();}throw e;}
}
export async function readExperiments(session:string){
 return transaction(async c=>{const row=await sessionRow(c,session);return row.experiments_ciphertext?decrypt<Experiment[]>(row.experiments_ciphertext,experimentContext(row.hevy_user_id)):[];});
}
export async function changeExperiments(session:string,mutate:(items:Experiment[])=>Experiment[]){
 // Verify live authorization before processing stored data.
 await authorized(session,t=>hevyGet("/v1/workouts/count",t));
 return transaction(async c=>{const row=await sessionRow(c,session,true);const old=row.experiments_ciphertext?decrypt<Experiment[]>(row.experiments_ciphertext,experimentContext(row.hevy_user_id)):[];const items=mutate(old);await c.query("update dna_connections set experiments_ciphertext=$1,touched_at=now() where hevy_user_id=$2",[encrypt(items,experimentContext(row.hevy_user_id)),row.hevy_user_id]);return items;});
}
export async function disconnect(session:string){
 await transaction(async c=>{const row=await sessionRow(c,session,true);await c.query("delete from dna_connections where hevy_user_id=$1",[row.hevy_user_id]);});
}
export async function cleanup(){
 // Expired sessions and connections without an active app session have no ongoing use.
 await db().query("delete from dna_sessions where expires_at<=now()");
 await db().query("delete from dna_connections c where not exists (select 1 from dna_sessions s where s.hevy_user_id=c.hevy_user_id)");
 // Check revocation for active connections without retaining workout history.
 const rows=await db().query<Connection>("select * from dna_connections order by touched_at limit 100");
 let checked=0;
 for(const r of rows.rows){
  try{const t=decrypt<Tokens>(r.token_ciphertext,tokenContext(r.hevy_user_id));if(t.expiresAt>Date.now()+60000){await hevyGet("/v1/workouts/count",t.access);}
    else{await transaction(async c=>{const x=await c.query<Connection>("select * from dna_connections where hevy_user_id=$1 for update",[r.hevy_user_id]);const current=x.rows[0];if(!current)return;const old=decrypt<Tokens>(current.token_ciphertext,tokenContext(r.hevy_user_id));if(old.expiresAt>Date.now()+60000)return;try{const newToken=await exchange("refresh_token",old.refresh);await c.query("update dna_connections set token_ciphertext=$1,token_version=$2,touched_at=now() where hevy_user_id=$3",[encrypt({access:newToken.access,refresh:newToken.refresh,expiresAt:newToken.expiresAt},tokenContext(r.hevy_user_id)),randomToken(),r.hevy_user_id]);}catch(e){if(e instanceof HevyError&&e.code==="invalid_grant")await c.query("delete from dna_connections where hevy_user_id=$1",[r.hevy_user_id]);else throw e;}});}checked++;
  }catch(e){if(e instanceof HevyError&&e.status===401)await db().query("delete from dna_connections where hevy_user_id=$1 and token_version=$2",[r.hevy_user_id,r.token_version]);}
  await db().query("update dna_connections set touched_at=now() where hevy_user_id=$1",[r.hevy_user_id]);
 }
 return {checked};
}
export async function reserveAiRequest(session:string){
 return transaction(async c=>{const row=await sessionRow(c,session,true);const result=await c.query("update dna_connections set last_ai_request_at=now() where hevy_user_id=$1 and (last_ai_request_at is null or last_ai_request_at < now()-interval '30 seconds')",[row.hevy_user_id]);return result.rowCount===1;});
}

const planContext=(uid:string)=>`plans:${uid}`;
export async function readPlans(session:string){
 return transaction(async c=>{const row=await sessionRow(c,session);return row.plans_ciphertext?decrypt<PlanDraft[]>(row.plans_ciphertext,planContext(row.hevy_user_id)):[];});
}
export async function changePlans(session:string,mutate:(items:PlanDraft[])=>PlanDraft[]){
 await authorized(session,t=>hevyGet("/v1/workouts/count",t));
 return transaction(async c=>{const row=await sessionRow(c,session,true);const old=row.plans_ciphertext?decrypt<PlanDraft[]>(row.plans_ciphertext,planContext(row.hevy_user_id)):[];const items=mutate(old);await c.query("update dna_connections set plans_ciphertext=$1,touched_at=now() where hevy_user_id=$2",[encrypt(items,planContext(row.hevy_user_id)),row.hevy_user_id]);return items;});
}
