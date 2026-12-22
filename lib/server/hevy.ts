import {normalizeDataset} from "@/lib/normalize";
import type {Dataset} from "@/lib/types";
import { callbackURL } from "./security";
export type Tokens={access:string;refresh:string;expiresAt:number};
export type Grant=Tokens&{userId?:string;username?:string};
export class HevyError extends Error{constructor(public status:number,public code:string){super(code);}}
type Fetcher=typeof fetch;
export function oauthURL(state:string){const u=new URL("https://hevy.com/oauth/authorize");u.searchParams.set("client_id",process.env.HEVY_CLIENT_ID??"");u.searchParams.set("redirect_uri",callbackURL());u.searchParams.set("state",state);return u.toString();}
export async function exchange(grant:"authorization_code"|"refresh_token",value:string,fetcher:Fetcher=fetch):Promise<Grant>{
 const body=new URLSearchParams({grant_type:grant,client_id:process.env.HEVY_CLIENT_ID??"",client_secret:process.env.HEVY_CLIENT_SECRET??"",[grant==="authorization_code"?"code":"refresh_token"]:value});
 const res=await fetcher("https://hevy.com/api/token",{method:"POST",body,redirect:"error",cache:"no-store",signal:AbortSignal.timeout(12000),headers:{"Content-Type":"application/x-www-form-urlencoded","Accept":"application/json"}});
 const json=await res.json().catch(()=>({}));
 if(!res.ok)throw new HevyError(res.status,json?.error==="invalid_grant"?"invalid_grant":"token_exchange_failed");
 if(!json||typeof json.access_token!=="string"||!json.access_token.trim()||typeof json.refresh_token!=="string"||!json.refresh_token.trim()||!Number.isFinite(Number(json.expires_in))||Number(json.expires_in)<=0||!Number.isFinite(Date.now()+Number(json.expires_in)*1000))throw new HevyError(502,"invalid_token_response");
 return {access:json.access_token,refresh:json.refresh_token,expiresAt:Date.now()+Number(json.expires_in)*1000,userId:typeof json.user_id==="string"?json.user_id:undefined,username:typeof json.username==="string"?json.username:undefined};
}
export async function hevyGet(path:string,token:string,fetcher:Fetcher=fetch):Promise<Record<string,unknown>>{
 if(!/^\/v1\/(workouts(?:\/count)?|exercise_templates)(?:\?|$)/.test(path))throw new Error("Endpoint not permitted");
 const request=()=>fetcher("https://api.hevyapp.com"+path,{headers:{Authorization:`Bearer ${token}`,Accept:"application/json"},redirect:"error",cache:"no-store",signal:AbortSignal.timeout(12000)});
 let res=await request();
 if([429,502,503,504].includes(res.status)){
  const hint=res.headers.get("retry-after");
  const wait=hint===null?500:/^\d+$/.test(hint)?Number(hint)*1000:Date.parse(hint)-Date.now();
  if(Number.isFinite(wait)&&wait<=2500){
   await res.body?.cancel();
   await new Promise(resolve=>setTimeout(resolve,Math.max(100,wait)));
   res=await request();
  }
 }
 if(!res.ok)throw new HevyError(res.status,res.status===429?"rate_limited":res.status===401?"unauthorized":"hevy_request_failed");
 const j=await res.json();if(j===null||typeof j!=="object"||Array.isArray(j))throw new HevyError(502,"invalid_api_response");return j;
}
export async function paginated(path:"/v1/workouts"|"/v1/exercise_templates",key:"workouts"|"exercise_templates",token:string,fetcher:Fetcher=fetch){
 const pageSize=path==="/v1/workouts"?10:100;
 const get=(page:number)=>hevyGet(`${path}?page=${page}&pageSize=${pageSize}`,token,fetcher);
 const first=await get(1),pageCount=Number(first.page_count);
 if(!Number.isInteger(pageCount)||pageCount<0||pageCount>1500||!Array.isArray(first[key]))throw new HevyError(502,"invalid_pagination");
 const out:unknown[]=[...first[key]];
 // Bounded parallelism; reject rather than report success for a partial import.
 for(let p=2;p<=pageCount;p+=3){
  const results=await Promise.all(Array.from({length:Math.min(3,pageCount-p+1)},(_,i)=>get(p+i)));
  for(const r of results){if(!Array.isArray(r[key])||Number(r.page_count)!==pageCount)throw new HevyError(409,"history_changed_retry");out.push(...r[key]);}
 }
 return out;
}
export async function fetchDataset(token:string,fetcher:Fetcher=fetch):Promise<Dataset>{
 const before=await hevyGet("/v1/workouts/count",token,fetcher);
 const raw=await paginated("/v1/workouts","workouts",token,fetcher);
 const templates=await paginated("/v1/exercise_templates","exercise_templates",token,fetcher);
 const after=await hevyGet("/v1/workouts/count",token,fetcher);
 const initial=before.workout_count??before.count,final=after.workout_count??after.count;
 if(typeof initial!=="number"||!Number.isInteger(initial)||initial<0||typeof final!=="number"||!Number.isInteger(final)||final<0)throw new HevyError(502,"invalid_api_response");
 const ids=raw.map(x=>x&&typeof x==="object"&&!Array.isArray(x)?(x as {id?:unknown}).id:undefined);
 if(initial!==final||ids.some(id=>typeof id!=="string"||!id.trim())||ids.length!==initial||new Set(ids).size!==initial)throw new HevyError(409,"history_changed_retry");
 return normalizeDataset(raw,templates,false);
}
