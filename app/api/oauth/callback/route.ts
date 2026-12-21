import {NextRequest} from "next/server";
import {configured,cookieName,verifyState} from "@/lib/server/security";
import {isCurrentConsentState} from "@/lib/consent";
import {exchange,HevyError} from "@/lib/server/hevy";
import {connect} from "@/lib/server/store";
import {cookieOptions,redirect,json} from "@/lib/server/http";
export async function GET(req:NextRequest){
 if(!configured())return json({error:"OAuth not configured."},503);
 const state=req.nextUrl.searchParams.get("state"),stored=req.cookies.get(cookieName("state"))?.value,code=req.nextUrl.searchParams.get("code");
 const finish=(path:string)=>{const r=redirect(path);r.cookies.set(cookieName("state"),"",cookieOptions(0));r.headers.set("Cache-Control","no-store");return r;};
 if(!isCurrentConsentState(stored)||!verifyState(stored,state)||!code||req.nextUrl.searchParams.has("error"))return finish("/?connection=cancelled");
 // Log only a fixed stage and allowlisted category, never OAuth values, raw errors or SQL.
 let stage:"token_exchange"|"save_session"="token_exchange";
 try{
  const grant=await exchange("authorization_code",code);
  stage="save_session";
  const session=await connect(grant);
  const r=finish("/?connection=success");r.cookies.set(cookieName("session"),session,cookieOptions(60*60*24*30));return r;
 }catch(error){
  let category="unexpected";
  if(error instanceof HevyError){
   category=error.code==="invalid_grant"?"invalid_grant":error.code==="invalid_token_response"?"invalid_token_response":error.status===401?"hevy_unauthorized":error.status===403?"hevy_forbidden":error.status===400?"hevy_bad_request":error.status===429?"hevy_rate_limited":"hevy_unavailable";
  }else if(error instanceof Error){
   const code=(error as Error&{code?:unknown}).code;
   if(error.message==="Missing Hevy identity")category="missing_hevy_identity";
   else if(error.message==="Invalid encryption key")category="invalid_encryption_key";
   else if(error.name==="TimeoutError"||error.name==="AbortError")category="timeout";
   else if(code==="28P01"||code==="28000")category="database_authentication";
   else if(code==="42501")category="database_permission";
   else if(code==="42P01"||code==="42703")category="database_schema";
   else if(["CERT_HAS_EXPIRED","SELF_SIGNED_CERT_IN_CHAIN","DEPTH_ZERO_SELF_SIGNED_CERT","UNABLE_TO_VERIFY_LEAF_SIGNATURE","UNABLE_TO_GET_ISSUER_CERT_LOCALLY","ERR_TLS_CERT_ALTNAME_INVALID"].includes(String(code)))category="certificate_validation";
   else if(["ENOTFOUND","ETIMEDOUT","ECONNREFUSED","ECONNRESET","EHOSTUNREACH"].includes(String(code)))category="network_connection";
   else if(error instanceof TypeError&&stage==="token_exchange")category="hevy_network";
  }
  console.error("[gym-dna] OAuth callback failed", {stage,category});
  return finish("/?connection=failed");
 }
}
