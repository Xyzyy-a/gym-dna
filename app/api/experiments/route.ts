import {NextRequest} from "next/server";
import {randomUUID} from "node:crypto";
import {changeExperiments} from "@/lib/server/store";
import {session,json,csrf,errorResponse} from "@/lib/server/http";
export async function POST(req:NextRequest){try{const rejected=csrf(req);if(rejected)return rejected;const s=session(req);const data=await req.json();if(!data||typeof data.targetId!=="string"||typeof data.factorId!=="string"||data.targetId===data.factorId||[data.targetId,data.factorId].some(x=>!x||x.length>100)||typeof data.name!=="string"||!data.name.trim()||data.name.length>100)return json({error:"Invalid experiment."},400);
 const rows=await changeExperiments(s,old=>{if(old.length>=20)throw Error("Maximum experiments");return [...old,{id:randomUUID(),targetId:data.targetId,factorId:data.factorId,name:data.name.trim(),createdAt:new Date().toISOString(),sequence:["A","B","B","A","B","A","A","B"]}];});return json({experiments:rows});
}catch(e){return errorResponse(e);}}
export async function DELETE(req:NextRequest){try{const rejected=csrf(req);if(rejected)return rejected;const s=session(req),id=req.nextUrl.searchParams.get("id");if(!id)return json({error:"Missing experiment ID."},400);const rows=await changeExperiments(s,old=>old.filter(x=>x.id!==id));return json({experiments:rows});}catch(e){return errorResponse(e);}}
