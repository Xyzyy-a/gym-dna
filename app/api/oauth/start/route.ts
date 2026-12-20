import {NextResponse} from "next/server";
import {configured,cookieName,randomToken} from "@/lib/server/security";
import {oauthURL} from "@/lib/server/hevy";
import {cookieOptions} from "@/lib/server/http";
export async function GET(){if(!configured())return NextResponse.json({error:"Hevy OAuth is not configured. See README."},{status:503});const state=randomToken();const response=NextResponse.redirect(oauthURL(state));response.cookies.set(cookieName("state"),state,cookieOptions(600));response.headers.set("Cache-Control","no-store");return response;}
