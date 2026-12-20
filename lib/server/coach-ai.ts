import {GOALS,TOPICS,type Goal,type Topic,type Recommendation} from "../coach";
export function aiEnabled(){return Boolean(process.env.AI_HEVY_APPROVED==="true"&&process.env.AI_ZERO_RETENTION_VERIFIED==="true"&&process.env.OPENAI_API_KEY&&process.env.OPENAI_MODEL&&process.env.AI_RETENTION_NOTICE?.trim());}
export function aiDisclosure(){return aiEnabled()?{provider:"OpenAI",retention:process.env.AI_RETENTION_NOTICE!}:null;}
export type AiQuery={topic:Topic;goal:Goal;targetId:string|null;consent:true};
export function parseAiQuery(value:unknown):AiQuery|null{
 if(!value||typeof value!=="object")return null;
 const x=value as Record<string,unknown>;
 if(x.consent!==true||!TOPICS.includes(x.topic as Topic)||!GOALS.includes(x.goal as Goal)||!(x.targetId===null||typeof x.targetId==="string"&&x.targetId.length>0&&x.targetId.length<=100))return null;
 return {topic:x.topic as Topic,goal:x.goal as Goal,targetId:x.targetId as string|null,consent:true};
}
// Model sees a bounded, pseudonym-free list of recommendation categories and numeric evidence.
// No original workout IDs, exercise names, dates, free text, credentials, or raw sets leave the service.
export function modelCandidates(cards:Recommendation[]){
 return cards.slice(0,12).map((r,index)=>({index,topic:r.topic,level:r.level,facts:r.facts??{}}));
}
export function validateSelection(value:unknown,length:number):number[]|null{
 if(!value||typeof value!=="object")return null;
 const indexes=(value as {indexes?:unknown}).indexes;
 if(!Array.isArray(indexes)||indexes.length<1||indexes.length>Math.min(3,length)||!indexes.every(i=>Number.isInteger(i)&&i>=0&&i<length)||new Set(indexes).size!==indexes.length)return null;
 return indexes as number[];
}
export async function selectWithModel(cards:Recommendation[],topic:Topic,goal:Goal,fetcher:typeof fetch=fetch){
 if(!aiEnabled())throw Error("AI is disabled");
 const candidates=modelCandidates(cards);if(!candidates.length)return [];
 const response=await fetcher("https://api.openai.com/v1/responses",{method:"POST",headers:{Authorization:"Bearer "+process.env.OPENAI_API_KEY,"Content-Type":"application/json"},signal:AbortSignal.timeout(15000),body:JSON.stringify({
  model:process.env.OPENAI_MODEL,store:false,max_output_tokens:300,
  instructions:"Select up to three relevant evidence-backed recommendation indices for the user goal and topic. Prefer actionable review or test items over observations when supported. Never create recommendations, infer causality, or claim improvements. Return only indices from the supplied list. The interface renders source evidence, not generated claims.",
  input:JSON.stringify({topic,goal,candidates}),
  text:{format:{type:"json_schema",name:"recommendation_selection",strict:true,schema:{type:"object",properties:{indexes:{type:"array",items:{type:"integer"}}},required:["indexes"],additionalProperties:false}}}
 })});
 if(!response.ok)throw Error("AI provider unavailable");
 const result=await response.json();if(result.status!=="completed")throw Error("AI response incomplete");
 const content=(Array.isArray(result.output)?result.output:[]).flatMap((o:{type?:string;content?:unknown[]})=>o.type==="message"&&Array.isArray(o.content)?o.content:[]);
 const output=content.find((c:{type?:string})=>c.type==="output_text");
 if(!output||typeof output.text!=="string")throw Error("AI response missing");
 const selected=validateSelection(JSON.parse(output.text),candidates.length);
 if(!selected)throw Error("AI response invalid");
 return selected.map(i=>cards[i]);
}
