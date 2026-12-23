"use client";
import {useRef,useState} from "react";
import {Button} from "./ui/button";
import {experimentResults,percent,typicalVariation} from "@/lib/analytics";
import {simulatedExperimentSessions} from "@/lib/experiment-demo";
import type {Experiment,Finding} from "@/lib/types";

export function QuickTour({finding:f,pl,onEvidence}:{finding:Finding;pl:boolean;onEvidence:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const [step,setStep]=useState(0);
 const t=(en:string,polish:string)=>pl?polish:en;
 const pilot:Experiment={id:"walkthrough",targetId:f.targetId,factorId:f.factorId,
  createdAt:"2026-10-01T10:00:00Z",name:"Alex",sequence:["A","B","A","B"]};
 const result=step===3?experimentResults(pilot,simulatedExperimentSessions(pilot,"difference",4)):null;
 const variation=typicalVariation(f);
 const close=()=>ref.current?.close();
 return <>
  <Button variant="outline" aria-haspopup="dialog" onClick={()=>{setStep(1);ref.current?.showModal()}}>
   {t("Try the 45-second demo","Zobacz demo w 45 sekund")}
  </Button>
  <dialog ref={ref} aria-labelledby="tour-title" onClose={()=>setStep(0)}
   className="m-auto w-[min(30rem,94vw)] max-h-[90dvh] overflow-auto rounded-2xl border border-white/15 bg-[#1B1F25] text-white p-5 backdrop:bg-black/80">
   <div className="flex items-center justify-between gap-2">
    <strong className="green">{step} / 3 · {t("Alex · simulated","Alex · symulacja")}</strong>
    <Button size="sm" variant="outline" onClick={close}>{t("Close","Zamknij")}</Button>
   </div>
   <div aria-live="polite" aria-atomic="true" className="my-5 space-y-3">
    <h2 id="tour-title">{step===1?t("Does exercise order matter?","Czy kolejność ma znaczenie?"):step===2?t("Change only the order","Zmień tylko kolejność"):t("What should Alex do next?","Co dalej dla Alexa?")}</h2>
    {step===1&&<>
     <p>{t("After three years of lifting, Alex feels stuck on Bench Press. We compared the first working set in similar workouts.","Alex ćwiczy od trzech lat i utknął na ławce. Porównaliśmy pierwszą serię roboczą z podobnych treningów.")}</p>
     <strong className="block text-4xl">{percent(f.delta)}</strong>
     <p>{t("Median difference in estimated bench strength with incline presses before bench versus after it.","Mediana różnicy szacowanej siły na ławce płaskiej, gdy skos był przed nią zamiast po niej.")}</p>
     <p>{f.pairs.length} {t("matched pairs","dopasowanych par")}{variation.value!==null&&<> · {t("Typical variation","Typowa zmienność")} {variation.value.toFixed(1)}%</>}</p>
     <p>{t("Other factors could explain the difference. Test it.","Różnica może mieć inne przyczyny. Sprawdźmy to.")}</p>
    </>}
    {step===2&&<>
     <ol className="space-y-2">{pilot.sequence.map((v,i)=><li className="rounded-lg bg-white/5 p-2" key={i}>{i+1} · {v} · {v==="A"?f.target:f.factor} → {v==="A"?f.factor:f.target}</li>)}</ol>
     <p>{t("Keep reps and rest similar. Record weight, reps and RPE (how hard the set felt, out of 10) in Hevy. Sync after four sessions.","Zachowaj podobne powtórzenia i przerwy. W Hevy zapisz ciężar, powtórzenia i RPE (trudność serii do 10). Po czterech sesjach zsynchronizuj dane.")}</p>
    </>}
    {result&&<>
     <strong className="block text-4xl">{percent(result.pilotDelta)}</strong>
     <p>{t("Preliminary result · B compared with A","Wstępny wynik · B względem A")}</p>
     {result.pairs.map((p,i)=><p key={i}>{t("Pair","Para")} {i+1} · {percent(p.delta)}</p>)}
     <p>{result.pilotDelta!==null&&result.pairs.every(p=>p.delta<0)?t("Both pairs favor bench first. Keep the plan for now and test four more sessions before deciding.","W obu parach lepiej wypadła ławka płaska jako pierwsza. Zachowaj plan i sprawdź jeszcze cztery sesje przed decyzją."):t("Inconclusive. Collect more comparable sessions.","Wynik niejednoznaczny. Zbierz więcej podobnych sesji.")}</p>
    </>}
   </div>
   <div className="flex flex-wrap gap-2">
    {step<3?<Button onClick={()=>setStep(step+1)}>{step===1?t("See four sessions","Pokaż cztery sesje"):t("Run simulation","Uruchom symulację")}</Button>:<>
     <Button asChild><a href="/connect">{t("Connect my Hevy","Połącz moje Hevy")}</a></Button>
     <Button variant="outline" onClick={()=>{close();onEvidence()}}>{t("Alex’s evidence","Dowody Alexa")}</Button>
    </>}
    {step>1&&<Button variant="outline" onClick={()=>setStep(step-1)}>{t("Back","Wstecz")}</Button>}
   </div>
  </dialog>
 </>;
}
