"use client";
import {ResponsiveContainer,ScatterChart,Scatter,XAxis,YAxis,Tooltip,CartesianGrid,ReferenceLine} from "recharts";
import {History,ArrowRight,ShieldCheck} from "lucide-react";
import {Card} from "./ui/card";
import {Button} from "./ui/button";
import {useLocale} from "./i18n";
import {historyBridge} from "@/lib/history-bridge";
import {percent} from "@/lib/analytics";
import type {Session} from "@/lib/types";
export function HistoryBridgeCard({rows,id,workoutId,onAudit}:{rows:Session[];id:string;workoutId?:string;onAudit?:(id:string)=>void}){
 const {language}=useLocale(),pl=language==="pl",r=historyBridge(rows,id,workoutId);
 const label=(en:string,pol:string)=>pl?pol:en;
 const date=(s:string)=>new Intl.DateTimeFormat(pl?"pl-PL":"en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(s));
 if(!r)return null;
 const kind=r.kind==="exact"?label("Matched context","Dopasowany kontekst"):r.kind==="near"?label("Similar context","Zbliżony kontekst"):r.kind==="context_changed"?label("Context changed","Zmieniony kontekst"):label("First record","Pierwszy zapis");
 const comparison=r.difference!==null;
 const row=(s:Session,latest=false)=><div key={s.workoutId} className={"bridge-record"+(latest?" bridge-current":"")}><div className="min-w-0"><span className="tiny muted">{latest?label("Selected set","Wybrana seria"):date(s.date)}</span><strong className="block text-sm mt-1 break-words">{latest?date(s.date):s.title}</strong></div><div className="text-right shrink-0"><strong className="text-sm tabular-nums">{s.weight} kg × {s.reps}</strong><div className="tiny muted">RPE {s.rpe??"—"}</div></div>{onAudit&&<button className="bridge-audit" aria-label={label("Inspect workout on ","Sprawdź trening z ")+date(s.date)} onClick={()=>onAudit(s.workoutId)}><ArrowRight size={15}/></button>}</div>;
 return <Card className="md:col-span-2 history-bridge">
  <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><div className="eyebrow"><History size={15}/>{label("HISTORY BRIDGE","MOST HISTORII")}</div><h2 className="!text-xl mt-2">{r.gapDays!==null?label("Your history doesn't reset","Twoja historia się nie zeruje"):label("Every session has context","Każda sesja ma kontekst")}</h2><p className="tiny muted mt-1 break-words">{r.current.exerciseTitle} · {label("Searches your complete logged history","Przeszukuje całą zapisaną historię")}</p></div><span className={"badge "+(r.kind==="exact"?"green":"amber")}>{kind}</span></div>
  <div className="bridge-layout mt-4">
  <div className="bridge-summary"><span className="tiny muted">{comparison?label("Observed set vs earlier median","Seria względem wcześniejszej mediany"):label("Latest recorded first set","Ostatnia zapisana pierwsza seria")}</span><div className={"bridge-number"+(comparison&&r.difference!<0?" bridge-negative":"")}>{comparison?percent(r.difference):<>{r.current.weight}<small> kg × {r.current.reps}</small></>}</div><p className="tiny muted mt-1">{comparison?`${r.current.score.toFixed(1)} kg e1RM / ${r.median?.toFixed(1)} kg ${label("earlier median","wcześniejsza mediana")} · ${label("descriptive only","wyłącznie opisowo")}`:label("No percentage inferred without two comparable earlier sets.","Nie wyliczamy procentu bez dwóch porównywalnych starszych serii.")}</p>
  <div className="bridge-stats mt-4"><div><strong>{r.reference.length}</strong><span>{label("Earlier records","Starsze zapisy")}</span></div><div><strong>{r.oldestDays??"—"}{r.oldestDays!==null?"d":""}</strong><span>{label("Oldest reference","Najstarsza referencja")}</span></div>{r.gapDays!==null&&<div><strong>{r.gapDays}d</strong><span>{label("Gap in eligible logs","Przerwa w kwalifikujących się zapisach")}</span></div>}</div>
  {r.gapDays!==null&&<p className="tiny muted mt-3">{label("Records from before the gap are used as an archive; the recent segment has","Zapisy sprzed przerwy służą jako archiwum; obecny segment ma")} {r.phaseCount} {label("eligible sessions. A logging gap does not prove a training break.","kwalifikujących się sesji. Brak zapisu nie dowodzi przerwy w treningu.")}</p>}
  </div>
  <div className="min-w-0 space-y-2"><p className="tiny muted">{label("Traceable reference records","Dokładne zapisy referencyjne")}</p>{r.reference.map(s=>row(s))}{r.reference.length>0&&<div className="bridge-gap" aria-label={label("Current record follows older references","Aktualny zapis po starszych referencjach")}/>} {row(r.current,true)}</div>
  </div>
  {r.reference.length>0&&<div className="mt-4 min-w-0" role="group" aria-label={label("Historical e1RM timeline","Oś historycznych szacunków 1RM")}>
    <h3 className="text-sm font-semibold">{label("Historical e1RM timeline","Oś historycznych szacunków 1RM")}</h3>
    <p className="tiny muted mt-1">{label("Each point is one recorded set. Horizontal spacing is actual elapsed time.","Każdy punkt oznacza zapisaną serię. Odstępy odpowiadają rzeczywistemu upływowi czasu.")}</p>
    <div style={{height:190,width:"100%"}}><ResponsiveContainer width="100%" height="100%"><ScatterChart margin={{left:0,right:16,top:15,bottom:0}}>
      <CartesianGrid stroke="#34404b" strokeDasharray="3 4"/>
      <XAxis type="number" dataKey="time" domain={["dataMin","dataMax"]} tickFormatter={v=>new Intl.DateTimeFormat(pl?"pl-PL":"en-GB",{day:"numeric",month:"short",timeZone:"UTC"}).format(v)} tick={{fill:"#a4b2bf",fontSize:10}} minTickGap={30}/>
      <YAxis type="number" dataKey="score" unit=" kg" domain={["auto","auto"]} tick={{fill:"#a4b2bf",fontSize:10}} width={62}/>
      <Tooltip content={({active,payload})=>active&&payload?.length?<div className="lab-note"><strong>{date(new Date(payload[0].payload.time).toISOString())}</strong><p>{payload[0].payload.score.toFixed(1)} kg e1RM</p></div>:null}/>
      {r.median!==null&&<ReferenceLine y={r.median} stroke="#6887ff" strokeDasharray="4 4"/>}
      <Scatter name={label("Earlier records","Starsze zapisy")} data={r.reference.map(s=>({time:Date.parse(s.date),score:s.score}))} fill="#84939e" isAnimationActive={false}/>
      <Scatter name={label("Selected set","Wybrana seria")} data={[{time:Date.parse(r.current.date),score:r.current.score}]} fill="#62e6b1" isAnimationActive={false}/>
    </ScatterChart></ResponsiveContainer></div>
    <p className="tiny muted"><span className="mr-3">● {label("Earlier records","Starsze zapisy")}</span><span className="green mr-3">● {label("Selected set","Wybrana seria")}</span>{r.median!==null&&<span style={{color:"#a1b5ff"}}>– – {label("Earlier median","Wcześniejsza mediana")}</span>}</p>
  </div>}
  <div className="notice mt-4"><ShieldCheck size={15} className="inline mr-2"/>{r.kind==="context_changed"?label("The context or effort changed. Showing previous logs without calculating a difference.","Kontekst lub wysiłek się zmieniły. Pokazujemy poprzednie zapisy bez wyliczania różnicy."):r.kind==="first"?label("This is a new baseline. Your next usual logged sessions will automatically extend the history.","To punkt wyjścia. Kolejne zwykłe sesje automatycznie rozbudują historię."):r.kind==="near"?label("Similar exercise context, ±1 rep and RPE. This is a loose historical reference; changes in effort or goals are possible.","Zbliżony kontekst, ±1 powtórzenie i RPE. To orientacyjna referencja historyczna; wysiłek i cel mogły się zmienić."):label("Same exercise, set type, order, exercise mix, rep count and recorded RPE. Old results are not a current strength prediction.","To samo ćwiczenie, typ serii, kolejność, zestaw ruchów, powtórzenia i zapisane RPE. Starsze wyniki nie przewidują aktualnej siły.")} {r.missingRpe&&label("RPE is missing; effort is unknown.","Brakuje RPE; rzeczywisty wysiłek jest nieznany.")}</div>
  <p className="tiny muted mt-3">{label("Next step: log your usual sessions consistently. Do not try to match old weights solely because of this comparison. Historical differences do not establish stagnation, physiological recovery or a causal effect.","Następny krok: regularnie zapisuj swoje zwykłe sesje. Nie próbuj odtwarzać starych ciężarów tylko na podstawie porównania. Różnice historyczne nie dowodzą stagnacji, regeneracji ani związku przyczynowego.")}</p>
  {onAudit&&<Button size="sm" variant="outline" className="mt-3" onClick={()=>onAudit(r.current.workoutId)}>{label("Inspect this workout","Sprawdź ten trening")}<ArrowRight size={14}/></Button>}
 </Card>;
}
