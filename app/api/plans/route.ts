import {NextRequest} from "next/server";
import {changePlans} from "@/lib/server/store";
import {parsePlan} from "@/lib/planner";
import {session,json,csrf,errorResponse} from "@/lib/server/http";
export async function POST(req:NextRequest){
 try{const rejected=csrf(req);if(rejected)return rejected;const s=session(req);
  const body=await req.text();if(body.length>30000)return json({error:"Plan is too large."},413);
  let input:unknown;try{input=JSON.parse(body);}catch{return json({error:"Invalid plan."},400);}
  const parsed=parsePlan(input);if(!parsed)return json({error:"Invalid plan. Check its exercise, equipment and draft limits."},400);
  const plan={...parsed,updatedAt:new Date().toISOString()};
  const plans=await changePlans(s,old=>{if(old.length>=12&&!old.some(p=>p.id===plan.id))throw Error("Maximum plans.");return [...old.filter(p=>p.id!==plan.id),plan];});
  return json({plans});
 }catch(e){return errorResponse(e);}
}
export async function DELETE(req:NextRequest){try{const rejected=csrf(req);if(rejected)return rejected;const s=session(req),id=req.nextUrl.searchParams.get("id");if(!id||id.length>80)return json({error:"Invalid plan ID."},400);const plans=await changePlans(s,old=>old.filter(x=>x.id!==id));return json({plans});}catch(e){return errorResponse(e);}}
