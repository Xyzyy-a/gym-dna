import {ConsentForm} from "@/components/consent-form";
import {configured} from "@/lib/server/security";
export const dynamic = "force-dynamic";
export default function Connect(){return <ConsentForm configured={configured()} operator={process.env.PRIVACY_OPERATOR} contact={process.env.PRIVACY_CONTACT}/>;}
