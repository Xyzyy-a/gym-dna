import {createCipheriv,createDecipheriv,createHash,randomBytes,timingSafeEqual} from "node:crypto";
export const randomToken=()=>randomBytes(32).toString("base64url");
export const hashSession=(s:string)=>createHash("sha256").update(s).digest("hex");
export function safeEqual(a:string,b:string){const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb);}
export function configured(){return Boolean(process.env.APP_URL&&process.env.HEVY_CLIENT_ID&&process.env.HEVY_CLIENT_SECRET&&process.env.DATABASE_URL&&process.env.TOKEN_ENCRYPTION_KEY&&process.env.PRIVACY_OPERATOR&&process.env.PRIVACY_CONTACT&&process.env.PRIVACY_PROVIDERS&&process.env.PRIVACY_LEGAL_BASIS);}
export function appOrigin(){if(!process.env.APP_URL)throw new Error("Missing APP_URL");const u=new URL(process.env.APP_URL);if(u.protocol!=="https:"&&!(u.protocol==="http:"&&["localhost","127.0.0.1"].includes(u.hostname)))throw new Error("APP_URL must use HTTPS");if(u.pathname!=="/"||u.search||u.hash)throw new Error("APP_URL must be an origin");return u.origin;}
export const isSecure=()=>appOrigin().startsWith("https:");
export const cookieName=(kind:"session"|"state")=>`${isSecure()?"__Host-":""}dna_${kind}`;
export function validOrigin(request:Request){return request.headers.get("origin")===appOrigin();}
export const callbackURL=()=>appOrigin()+"/api/oauth/callback";
export function verifyState(cookie:string|undefined,provided:string|null){return Boolean(cookie&&provided&&cookie.length>=32&&safeEqual(cookie,provided));}
function key(){const k=Buffer.from(process.env.TOKEN_ENCRYPTION_KEY??"","base64");if(k.length!==32)throw Error("Invalid encryption key");return k;}
export function encrypt(value:unknown,context:string){const iv=randomBytes(12),cipher=createCipheriv("aes-256-gcm",key(),iv);cipher.setAAD(Buffer.from(context));const data=Buffer.concat([cipher.update(JSON.stringify(value),"utf8"),cipher.final()]);return [iv,cipher.getAuthTag(),data].map(b=>b.toString("base64url")).join(".");}
export function decrypt<T>(value:string,context:string):T{const [iv,tag,data]=value.split(".").map(p=>Buffer.from(p,"base64url"));const decipher=createDecipheriv("aes-256-gcm",key(),iv);decipher.setAAD(Buffer.from(context));decipher.setAuthTag(tag);return JSON.parse(Buffer.concat([decipher.update(data),decipher.final()]).toString("utf8")) as T;}
