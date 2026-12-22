import {NextRequest} from "next/server";
import {configured} from "@/lib/server/security";
import {session,json,errorResponse} from "@/lib/server/http";
import {aiDisclosure} from "@/lib/server/coach-ai";
import {identity,AuthError} from "@/lib/server/store";
export async function GET(req:NextRequest){if(!configured())return json({configured:false,connected:false});try{const id=await identity(session(req));return json({configured:true,connected:true,username:id.username,ai:aiDisclosure()});}catch(e){if(e instanceof AuthError)return json({configured:true,connected:false});return errorResponse(e);}}
