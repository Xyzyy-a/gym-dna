import {aiDisclosure} from "@/lib/server/coach-ai";
import {PrivacyContent} from "@/components/privacy-content";
export const dynamic = "force-dynamic";
export default function Privacy(){return <PrivacyContent ai={aiDisclosure()} operator={process.env.PRIVACY_OPERATOR} contact={process.env.PRIVACY_CONTACT} legalBasis={process.env.PRIVACY_LEGAL_BASIS} providers={process.env.PRIVACY_PROVIDERS}/>;}
