import {NextRequest,NextResponse} from "next/server";
import {appOrigin,cookieName,configured,isSecure,validOrigin} from "./security";
import {AuthError} from "./store";
import {HevyError} from "./hevy";
export const cookieOptions=(maxAge:number)=>({httpOnly:true,secure:isSecure(),sameSite:"lax" as const,path:"/",maxAge});
export function json(value:unknown,status=200){return NextResponse.json(value,{status,headers:{"Cache-Control":"no-store, private","Vary":"Cookie"}});}
export function session(req:NextRequest){if(!configured())throw new AuthError();const s=req.cookies.get(cookieName("session"))?.value;if(!s)throw new AuthError();return s;}
export function csrf(req:NextRequest){if(!validOrigin(req))return json({error:"Request origin rejected."},403);return null;}
export function errorResponse(e:unknown){
 if(e instanceof AuthError){const r=json({error:"Hevy connection ended. Connect again to continue."},401);if(configured())r.cookies.set(cookieName("session"),"",cookieOptions(0));return r;}
 if(e instanceof HevyError){const messages:Record<string,string>={rate_limited:"Hevy rate limit reached. Try again later.",history_changed_retry:"Your Hevy history changed during import. Sync again.",hevy_request_failed:"Hevy could not complete this request.",token_exchange_failed:"Hevy authorization could not be refreshed."};return json({error:messages[e.code]??"Hevy returned an unexpected response."},e.status===429?429:e.status===409?409:502);}
 return json({error:"Unable to complete the request. Check configuration and retry."},503);
}
export function redirect(path:string){return NextResponse.redirect(new URL(path,appOrigin()));}
