import {NextRequest} from "next/server";
import {authorized,readExperiments,readPlans} from "@/lib/server/store";
import {fetchDataset} from "@/lib/server/hevy";
import {session,json,errorResponse} from "@/lib/server/http";
export const maxDuration=60;
export async function GET(req:NextRequest){try{const s=session(req);const data=await authorized(s,t=>fetchDataset(t));const experiments=await readExperiments(s);const plans=await readPlans(s);return json({data,experiments,plans});}catch(e){return errorResponse(e);}}
