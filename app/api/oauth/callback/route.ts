import {NextRequest} from "next/server";
import {configured,cookieName,verifyState} from "@/lib/server/security";
import {isCurrentConsentState} from "@/lib/consent";
import {exchange} from "@/lib/server/hevy";
import {connect} from "@/lib/server/store";
import {cookieOptions,redirect,json} from "@/lib/server/http";
export async function GET(req:NextRequest){
 if(!configured())return json({error:"OAuth not configured."},503);
 const state=req.nextUrl.searchParams.get("state"),stored=req.cookies.get(cookieName("state"))?.value,code=req.nextUrl.searchParams.get("code");
 const finish=(path:string)=>{const r=redirect(path);r.cookies.set(cookieName("state"),"",cookieOptions(0));r.headers.set("Cache-Control","no-store");return r;};
 if(!isCurrentConsentState(stored)||!verifyState(stored,state)||!code||req.nextUrl.searchParams.has("error"))return finish("/?connection=cancelled");
 try{const grant=await exchange("authorization_code",code);const session=await connect(grant);const r=finish("/?connection=success");r.cookies.set(cookieName("session"),session,cookieOptions(60*60*24*30));return r;}catch{return finish("/?connection=failed");}
}
