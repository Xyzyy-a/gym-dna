import dictionary from "./pl.json";
export type Language="en"|"pl";
const pl:Record<string,string>=dictionary;
const escape=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const patterns=Object.entries(pl).filter(([k])=>/\{\d+\}/.test(k)).sort((a,b)=>b[0].replace(/\{\d+\}/g,"").length-a[0].replace(/\{\d+\}/g,"").length).map(([key,value])=>{
 const indexes=[...key.matchAll(/\{(\d+)\}/g)].map(m=>Number(m[1]));
 const regex=new RegExp("^"+key.split(/\{\d+\}/).map(escape).join("(.+?)")+"$");
 return {regex,indexes,value};
});
/** Only call for application-owned text. User-authored titles and original Hevy exercise names stay as logged. */
export function translate(language:Language,text:string):string{
 if(language==="en"||!text)return text;
 if(Object.prototype.hasOwnProperty.call(pl,text))return pl[text];
 const trimmed=text.trim();
 if(Object.prototype.hasOwnProperty.call(pl,trimmed))return text.replace(trimmed,()=>pl[trimmed]);
 for(const {regex,indexes,value} of patterns){
  const m=trimmed.match(regex);if(!m)continue;
  const args=new Map(indexes.map((i,n)=>[i,m[n+1]]));
  const result=value.replace(/\{(\d+)\}/g,(_,n)=>{const a=args.get(Number(n))??"";return Object.prototype.hasOwnProperty.call(pl,a)?pl[a]:a;});
  return text.replace(trimmed,()=>result);
 }
 return text;
}
export function formatDate(language:Language,s:string){return new Intl.DateTimeFormat(language==="pl"?"pl-PL":"en",{month:"short",day:"numeric",timeZone:"UTC"}).format(new Date(s));}
