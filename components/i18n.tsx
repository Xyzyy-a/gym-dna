"use client";
import {createContext,useContext,useEffect,useMemo,useState,type ReactNode} from "react";
import {Globe2} from "lucide-react";
import {translate,formatDate,type Language} from "@/lib/i18n";
const KEY="gym-dna-language";
type Locale={language:Language;setLanguage:(l:Language)=>void;t:(s:string)=>string;localDate:(s:string)=>string;};
const Context=createContext<Locale>({language:"en",setLanguage:()=>{},t:s=>s,localDate:s=>formatDate("en",s)});
export function I18nProvider({children}:{children:ReactNode}){
 const [language,setLanguage]=useState<Language>("en");
 useEffect(()=>{try{const saved=localStorage.getItem(KEY);if(saved==="pl"||saved==="en")setLanguage(saved);}catch{}},[]);
 useEffect(()=>{document.documentElement.lang=language;},[language]);
 const value=useMemo<Locale>(()=>({language,setLanguage:l=>{setLanguage(l);try{localStorage.setItem(KEY,l);}catch{}},t:s=>translate(language,s),localDate:s=>formatDate(language,s)}),[language]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useLocale=()=>useContext(Context);
export function LanguageSwitch(){
 const {language,setLanguage,t}=useLocale();
 return <label className="language-switch" title={t("Language")}><Globe2 size={15} aria-hidden="true"/><span className="sr-only">{t("Language")}</span><select aria-label={t("Language")} value={language} onChange={e=>setLanguage(e.target.value as Language)}><option value="en">EN · English</option><option value="pl">PL · Polski</option></select></label>;
}
