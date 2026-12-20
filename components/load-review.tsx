"use client";
import {useLocale} from "./i18n";
import {Card} from "./ui/card";
import {sameLoad} from "@/lib/review";
import type {Session} from "@/lib/types";
import {Scale} from "lucide-react";
export function LoadReview({rows,id}:{rows:Session[];id:string}){
 const {language,localDate}=useLocale(),pl=language==="pl",r=sameLoad(rows,id);
 if(!r)return <Card className="md:col-span-2"><h2>{pl?"Jak uzyskać pierwsze porównanie?":"How to get a first comparison"}</h2><p className="lead mt-2">{pl?"Analiza wymaga jednoznacznej kolejności i pierwszej serii roboczej z dodatnim ciężarem oraz 3–10 powtórzeniami. Serie rozgrzewkowe i superserie pomijamy. Nie zmieniaj planu tylko dla analizy.":"Analysis requires a clear order and a first work set with positive external weight and 3–10 reps. Warmups and supersets are excluded. Keep your usual training."}</p></Card>;
 const {latest,previous,baseline,change}=r;
 return <Card className="md:col-span-2 load-review">
 <div className="eyebrow"><Scale size={14}/>{pl?"Przy tym samym ciężarze":"At the same weight"}</div>
 <div className="load-layout mt-3"><div><h2 className="!text-lg">{latest.exerciseTitle} · {latest.weight} kg</h2>
 <p className="lead mt-2">{pl?"Ostatnia kwalifikująca się seria":"Latest eligible set"} · {localDate(latest.date)} · <b className="text-white">{latest.reps} {pl?"powt.":"reps"}</b></p>
 {change!==null?<><div className="metric mt-3" style={{color:change>0?"#B6F36A":change<0?"#FB8585":"#eef1f4"}}>{change===0?(pl?"Bez zmiany":"Unchanged"):<>{change>0?"+":""}{change} {pl?"powt.":"reps"}</>}</div><p className="tiny muted mt-1">{pl?"Względem mediany wcześniejszych sesji":"Against the previous session median"} ({previous.length}) · {baseline} {pl?"powt.":"reps"}</p></>:<p className="lead mt-3">{pl?"Porównywalne wcześniejsze sesje":"Comparable earlier sessions"} · {previous.length}/3</p>}</div>
 <div className="space-y-2">{[...previous].reverse().concat(latest).map(s=><div key={s.workoutId} className="load-bar tiny"><span>{localDate(s.date)}</span><div className="progress-track"><div className="progress-fill" style={{width:s.reps*10+"%",background:s===latest?"#b6f36a":"#8294a8"}}/></div><b>{s.reps} ×</b></div>)}</div></div>
 <p className="tiny muted mt-4">{pl?"Do pięciu poprzednich sesji z 84 dni przed ostatnią serią. Ten sam ciężar, zestaw ćwiczeń, pozycja, kolejność i liczba wcześniejszych serii, typ serii oraz RPE.":"Up to five previous sessions within 84 days of the latest set. Same load, exercise mix, position, preceding order and set counts, set type and RPE."} {latest.rpe===null?(pl?"Brak RPE w obu warunkach. Wysiłek mógł się różnić.":"RPE missing throughout. Effort may differ."):"RPE "+latest.rpe+"."}</p>
 <p className="lead mt-2">{change===null?(pl?"Do porównania potrzeba trzech wcześniejszych zapisów. Jeśli powtórzysz tę sesję w swoim planie, zanotuj faktyczne powtórzenia i wysiłek.":"Three earlier records are needed. If this session recurs in your plan, log the actual reps and effort."):(pl?"Sprawdź, czy cel powtórzeń się zmienił. Jedna seria nie wystarczy do oceny progresu ani stagnacji.":"Check whether your rep target changed. One set cannot establish progress or a plateau.")}</p>
 </Card>
}
