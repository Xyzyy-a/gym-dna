"use client";
import Link from "next/link";
import {useState} from "react";
import {Shield,Link2} from "lucide-react";
import {LanguageSwitch,useLocale} from "@/components/i18n";
import {Button} from "@/components/ui/button";
import {consentCopy,CONSENT_VERSION} from "@/lib/consent";

export function ConsentForm({configured,operator,contact}:{configured:boolean;operator?:string;contact?:string}){
 const {language}=useLocale(), c=consentCopy[language], [accepted,setAccepted]=useState(false);
 return <main className="max-w-3xl mx-auto p-6 sm:p-10">
  <div className="flex items-center justify-between gap-3"><Link href="/" className="green text-sm">GYM DNA</Link><LanguageSwitch/></div>
  <section className="panel mt-6 space-y-4">
   <div className="flex items-center gap-3"><Shield className="green" size={24} aria-hidden="true"/><h1>{c.title}</h1></div>
   <p className="lead">{c.intro}</p>
   {operator&&<p className="tiny muted">{c.operator}: {operator}{contact&&<> · <a className="green" href={"mailto:"+contact}>{contact}</a></>}</p>}
   <p className="lead">{c.details}</p><p className="lead">{c.withdrawal}</p>
   <Link href="/privacy" className="green underline">{c.privacy}</Link>
   {configured?<form method="post" action="/api/oauth/start" className="space-y-4">
    <input type="hidden" name="consent_version" value={CONSENT_VERSION}/>
    <label className="flex items-start gap-3 rounded-lg border border-[#343b43] p-4 cursor-pointer">
     <input type="checkbox" name="consent" value="yes" required checked={accepted} onChange={e=>setAccepted(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#B6F36A]"/>
     <span>{c.consent}</span>
    </label>
    <p className="tiny muted">{c.continue} · {CONSENT_VERSION}</p>
    <Button type="submit" disabled={!accepted}><Link2 size={16} aria-hidden="true"/>{c.action}</Button>
   </form>:<div className="notice">{c.unavailable}</div>}
   <Button variant="outline" asChild><Link href="/demo">{c.decline}</Link></Button>
  </section>
 </main>;
}
