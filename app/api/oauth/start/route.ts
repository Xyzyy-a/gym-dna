import {NextRequest,NextResponse} from "next/server";
import {configured,cookieName,randomToken,validOrigin,appOrigin} from "@/lib/server/security";
import {oauthURL} from "@/lib/server/hevy";
import {cookieOptions,json} from "@/lib/server/http";
import {acceptsConsent,CONSENT_VERSION} from "@/lib/consent";
export async function GET(){
 if(!configured())return json({error:"Hevy OAuth is not configured. See README."},503);
 const r=NextResponse.redirect(new URL("/connect",appOrigin()),303);
 r.headers.set("Cache-Control","no-store");return r;
}
export async function POST(req:NextRequest){
 if(!configured())return json({error:"Hevy OAuth is not configured. See README."},503);
 if(!validOrigin(req))return json({error:"Request origin rejected."},403);
 if(!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded"))return json({error:"Consent form required."},400);
 let form:FormData;try{form=await req.formData();}catch{return json({error:"Invalid consent form."},400);}
 if(!acceptsConsent(form))return json({error:"Explicit current consent required."},400);
 const state=randomToken()+"."+CONSENT_VERSION;
 const response=NextResponse.redirect(oauthURL(state),303);
 response.cookies.set(cookieName("state"),state,cookieOptions(600));
 response.headers.set("Cache-Control","no-store");return response;
}
