import {NextRequest} from "next/server";
import {aiEnabled,parseAiQuery,selectWithModel} from "@/lib/server/coach-ai";
import {authorized,readExperiments,reserveAiRequest,identity} from "@/lib/server/store";
import {fetchDataset} from "@/lib/server/hevy";
import {session,csrf,json,errorResponse} from "@/lib/server/http";
import {analyze} from "@/lib/analytics";
import {coachReport,recommendationsFor} from "@/lib/coach";
export const maxDuration=60;
export async function POST(req:NextRequest){
 try{
  if(!aiEnabled())return json({error:"External AI is not enabled. Local Coach remains available."},503);
  const bad=csrf(req);if(bad)return bad;
  const s=session(req);await identity(s);
  // Only a short structured request is accepted, not client-supplied workout data or prompts.
  const body=await req.text();if(body.length>1024)return json({error:"Request too large."},413);
  let input:unknown;try{input=JSON.parse(body);}catch{return json({error:"Invalid request."},400);}
  const q=parseAiQuery(input);if(!q)return json({error:"Select a question and explicitly consent to AI processing."},400);
  if(!await reserveAiRequest(s))return json({error:"Wait 30 seconds before another AI request."},429);
  const data=await authorized(s,t=>fetchDataset(t)),experiments=await readExperiments(s),report=coachReport(data,analyze(data),experiments,q.goal);
  if(q.targetId&&!report.trends.some(t=>t.id===q.targetId))return json({error:"Unknown exercise in current history."},400);
  const cards=recommendationsFor(report,q.topic,q.targetId,q.goal);
  if(!cards.length)return json({mode:"local",cards:[],message:"No supported recommendation for this question."});
  try{const selected=await selectWithModel(cards,q.topic,q.goal);await identity(s);return json({mode:"model",cards:selected});}
  catch{await identity(s);return json({mode:"local",cards:cards.slice(0,3),message:"Model unavailable or invalid response. Showing verified local analysis."});}
 }catch(e){return errorResponse(e);}
}
