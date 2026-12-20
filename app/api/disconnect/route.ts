import {NextRequest} from "next/server";
import {disconnect,AuthError} from "@/lib/server/store";
import {session,json,csrf,cookieOptions,errorResponse} from "@/lib/server/http";
import {cookieName,configured} from "@/lib/server/security";
export async function POST(req:NextRequest){try{const rejected=csrf(req);if(rejected)return rejected;try{await disconnect(session(req));}catch(e){if(!(e instanceof AuthError))throw e;}const res=json({disconnected:true});if(configured())res.cookies.set(cookieName("session"),"",cookieOptions(0));return res;}catch(e){return errorResponse(e);}}
