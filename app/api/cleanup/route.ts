import {NextRequest} from "next/server";
import {cleanup} from "@/lib/server/store";
import {safeEqual} from "@/lib/server/security";
import {json,errorResponse} from "@/lib/server/http";
export const maxDuration=60;
export async function GET(req:NextRequest){const secret=process.env.CRON_SECRET;if(!secret||!safeEqual(req.headers.get("authorization")??"",`Bearer ${secret}`))return json({error:"Unauthorized."},401);try{return json(await cleanup());}catch(e){return errorResponse(e);}}
