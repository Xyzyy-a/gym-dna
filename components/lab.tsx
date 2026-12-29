"use client";
import { useState, useMemo } from "react";
import { useLocale } from "./i18n";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { ShareCard } from "./share-card";
import { analyze, experimentResults, percent } from "@/lib/analytics";
import { fingerprint, level, weekly } from "@/lib/profile";
import { verdict, type Action } from "@/lib/decision";
import type { Dataset, Experiment, Finding, Session } from "@/lib/types";
function useWords() {
  const { language } = useLocale();
  return (en: string, pl: string) => (language === "pl" ? pl : en);
}
type R = ReturnType<typeof experimentResults>;
export function Decision({
  e,
  r,
  target,
  factor,
  demo,
  save,
  busy,
  evidenceLevel=1,
}: {
  e: Experiment;
  r: R;
  target: string;
  factor: string;
  demo: boolean;
  save: (a: Action) => void;
  busy: boolean;
  evidenceLevel?: 1|4|5;
}) {
  const t = useWords(),
    v = verdict(e, r);
  if (!v.done)
    return (
      <p className="lab-note">
        {t("Next variant", "Następny wariant")} {e.sequence[r.accepted.length]}{" "}
        ·{" "}
        {e.sequence[r.accepted.length] === "A"
          ? target + " → " + factor
          : factor + " → " + target}
      </p>
    );
  if(e.sequence.length===4) return <section className="lab-note" aria-live="polite">
    <div className="eyebrow mb-2">L1 · {t("Exploratory result","Wynik wstępny")}</div><strong>{t("Four-session pilot completed","Pilotaż czterech sesji zakończony")}</strong>
    <p>{t("Preliminary B vs A","Wstępny wynik B względem A")} · {percent(r.pilotDelta)} · {r.pairs.length}/2 {t("pairs","par")}</p>
    <h3 className="font-semibold mt-3">{t("What the pairs show","Co pokazują pary")}</h3>
    <p>{r.pilotDelta===null
      ? t("Two comparable pairs with RPE are required. No reliable estimate yet.","Potrzeba dwóch porównywalnych par z RPE. Brakuje danych do oceny.")
      : Math.abs(r.pilotDelta)<2
      ? t("The median difference was below 2%. Neither order clearly stood out.","Różnica medianowa była poniżej 2%. Żadna kolejność wyraźnie się nie wyróżniała.")
      : !r.pairs.every(pair=>Math.sign(pair.delta)===Math.sign(r.pilotDelta!))
      ? t("The two pairs did not agree on which order performed better.","Obie pary nie wskazały zgodnie lepszej kolejności.")
      : t("Both pairs showed higher first-set performance for ","W obu parach wyższy wynik pierwszej serii dla ")+target+t(" with this order: "," odnotowano przy kolejności: ")+(r.pilotDelta<0?target+" → "+factor:factor+" → "+target)}</p>
    <h3 className="font-semibold mt-3">{t("Next workout","Następny trening")}</h3>
    <p>{r.pilotDelta===null
      ? t("Keep your routine. Check the logged weights, reps and RPE before planning another test.","Zachowaj swój plan. Sprawdź zapis ciężarów, powtórzeń i RPE przed kolejnym testem.")
      : t("Two pairs are preliminary. To check the pattern over four more sessions, start with ","Dwie pary dają wstępny wynik. Aby sprawdzić go w czterech kolejnych sesjach, zacznij od ")+factor+" → "+target+t(". Log weight, reps and RPE under similar conditions.",". Zapisz ciężar, powtórzenia i RPE w podobnych warunkach.")}</p>
    {v.canExtend&&!demo&&<Button disabled={busy} onClick={()=>save("extend")}>{t("Continue for four sessions","Kontynuuj przez cztery sesje")}</Button>}
    {r.pilotDelta!==null&&<ShareCard demo={demo} value={percent(r.pilotDelta)} title={target+" / "+factor} note={t("Preliminary · 2 pairs · B vs A","Wstępny · 2 pary · B vs A")}/>}
  </section>;
  return (
    <section className="lab-note" aria-live="polite">
      <h3 className="font-semibold mb-2">{r.delta===null?t("Sequence complete, result inconclusive","Sekwencja zakończona, wynik niejednoznaczny"):Math.abs(r.delta)<2?t("Small observed difference","Mała zaobserwowana różnica"):r.delta<0?t("Variant A had higher observed output","Wariant A miał wyższe zaobserwowane wyniki"):t("Variant B had higher observed output","Wariant B miał wyższe zaobserwowane wyniki")}</h3>
      <div className="eyebrow mb-2">L{evidenceLevel} · {evidenceLevel===5?t("Replicated personal test","Powtórzony test osobisty"):evidenceLevel===4?t("Completed personal test","Zakończony test osobisty"):t("Exploratory result","Wynik wstępny")}</div>
      <strong>
        {v.choice === "apply"
          ? t("Saved in My DNA", "Zapisano w Moim DNA")
          : v.choice === "dismiss"
            ? t("No change selected", "Wybrano brak zmian")
            : v.prefer
              ? t("Candidate rule", "Propozycja reguły")
              : t(
                  "Inconclusive • keep your current routine",
                  "Niejednoznaczny wynik • zachowaj obecny plan",
                )}
      </strong>
      {v.prefer && v.choice !== "dismiss" && (
        <p>
          {t("If ","Jeśli ")}{target}{t(" is your priority, try this order next time: "," jest priorytetem, na kolejnym treningu wypróbuj kolejność: ")}
          {v.prefer === "A" ? target + " → " + factor : factor + " → " + target}
        </p>
      )}
      <p>
        {t(
          "A suggestion requires at least 4 pairs, a median difference of 2% or more and 75% agreement. This does not prove causation.",
          "Sugestia wymaga minimum 4 par, co najmniej 2% różnicy medianowej i 75% zgodności kierunku. To nie dowodzi przyczynowości.",
        )}
      </p>
      {(!v.prefer || v.choice==="dismiss") && <p>{t("Keep your usual order next time. Log weight, reps and RPE for comparison.","Na następnym treningu zachowaj zwykłą kolejność. Zapisz ciężar, powtórzenia i RPE do porównania.")}</p>}
      {e.decision && !v.choice && (
        <p>
          {t(
            "Data changed. Review again.",
            "Dane się zmieniły. Oceń wynik ponownie.",
          )}
        </p>
      )}
      {!demo && (
        <p>
          {t(
            "Saving stores the decision and a check value with the encrypted experiment. Your workout records are not saved.",
            "Zapisujemy decyzję i skrót kontrolny w zaszyfrowanym eksperymencie. Nie zapisujemy treningów.",
          )}
        </p>
      )}
      {demo && (
        <p>
          {t(
            "Sandbox only. Changes reset on reload.",
            "Tylko w symulacji. Odświeżenie wyczyści zmiany.",
          )}
        </p>
      )}
      <div className="flex gap-2 flex-wrap mt-3">
        {v.choice ? (
          <Button disabled={busy} onClick={() => save("reset")}>
            {t("Undo decision", "Cofnij decyzję")}
          </Button>
        ) : (
          <>
            {v.prefer && (
              <Button disabled={busy} onClick={() => save("apply")}>
                {t("Apply to DNA", "Zapisz w DNA")}
              </Button>
            )}
            {v.canExtend && !demo && (
              <Button disabled={busy} onClick={() => save("extend")}>
                {t("Add one future A/B pair", "Dodaj jedną przyszłą parę A/B")}
              </Button>
            )}
            <Button
              disabled={busy}
              variant="outline"
              onClick={() => save("dismiss")}
            >
              {t("Keep current order", "Zostaw obecną kolejność")}
            </Button>
          </>
        )}
      </div>
      {r.delta !== null && (
        <ShareCard
          demo={demo}
          value={percent(r.delta)}
          title={target + " / " + factor}
          note={
            t("Order test · B vs A · ", "Test kolejności · B vs A · ") +
            r.pairs.length +
            t(" pairs", " par")
          }
        />
      )}
    </section>
  );
}
export function Profile({
  data,
  ss,
  id,
  title,
}: {
  data: Dataset;
  ss: Session[];
  id: string;
  title: string;
}) {
  const [offset, setOffset] = useState(30),
    t = useWords();
  const [p, old] = useMemo(
    () => [0, offset].map((x) => fingerprint(data, ss, id, x)),
    [data, ss, id, offset],
  );
  const kg = (n: number | null) => (n === null ? "—" : n.toFixed(1) + " kg");
  const rows = [
    [
      t("First set · median e1RM", "Pierwsza seria · mediana e1RM"),
      kg(p.strength),
      kg(old.strength),
    ],
    [
      t("Comparable trend · 84d", "Porównywalny trend · 84 dni"),
      percent(p.trend),
      percent(old.trend),
    ],
    [
      t("Active days", "Dni aktywne"),
      p.full ? p.days : "—",
      old.full ? old.days : "—",
    ],
    [
      t("Sets / week", "Serie / tydzień"),
      p.full && p.total ? (p.total / 4).toFixed(1) : "—",
      old.full && old.total ? (old.total / 4).toFixed(1) : "—",
    ],
    [
      t(
        "Rep change · last vs first",
        "Zmiana powtórzeń · ostatnia vs pierwsza",
      ),
      percent(p.repChange),
      percent(old.repChange),
    ],
    [
      t("Comparable sessions", "Porównywalne sesje"),
      p.comparable,
      old.comparable,
    ],
    [
      t("RPE coverage", "Dostępność RPE"),
      p.effort + "/" + p.n,
      old.effort + "/" + old.n,
    ],
  ];
  if (!data.workouts.length)
    return (
      <Card>
        {t(
          "Sync workouts to see your profile.",
          "Zsynchronizuj treningi, aby zobaczyć profil.",
        )}
      </Card>
    );
  return (
    <Card>
      <div className="flex gap-3 justify-between flex-wrap">
        <h2>DNA Fingerprint</h2>
        <select
          className="select"
          aria-label="DNA Evolution"
          value={offset}
          onChange={(e) => setOffset(+e.target.value)}
        >
          {[30, 60, 90].map((x) => (
            <option key={x} value={x}>
              −{x} {t("days", "dni")}
            </option>
          ))}
        </select>
      </div>
      <p className="lead mt-2">
        {title} · {t("28 days through", "28 dni do")}{" "}
        {new Date(p.end - 1).toISOString().slice(0, 10)} UTC
      </p>
      {[p, old].map((x, i) => (
        <div
          className="dna-bars"
          key={i}
          aria-label={i ? "−" + offset + "d" : "28d"}
        >
          {x.buckets.map((n, j) => (
            <i
              key={j}
              title={
                new Date(x.end - (28 - j) * 86400000)
                  .toISOString()
                  .slice(0, 10) +
                " · " +
                n
              }
              style={{
                height: n ? Math.min(100, 40 * n) + "%" : "10%",
                background: n ? (i ? "#809aff" : "#62e6b1") : "#374659",
              }}
            />
          ))}
        </div>
      ))}
      <div className="dna-row">
        <strong>DNA Evolution</strong>
        <strong className="green">{t("Now", "Teraz")}</strong>
        <strong>−{offset}d</strong>
      </div>
      {rows.map(([name, a, b]) => (
        <div className="dna-row" key={name}>
          <span>{name}</span>
          <b>{a}</b>
          <b>{b}</b>
        </div>
      ))}
      <p className="mt-4">
        {t(
          "Working sets by primary muscle",
          "Serie robocze według głównego mięśnia",
        )}
      </p>
      {p.muscles.map(([m, n]) => (
        <div key={m} className="dna-row">
          <span>{m}</span>
          <progress max={p.total} value={n} />
          <b>{n}</b>
        </div>
      ))}
      <p className="tiny muted mt-3">
        {t(
          "Rep change needs 6 sessions with matching load, set type and RPE. This does not measure fatigue. Bars show workouts per day. Strength needs 4 first sets. Trend uses matching contexts from Coach. Weekly volume and active days require a full window. Excluded sets",
          "Zmiana powtórzeń wymaga 6 sesji z takim samym ciężarem, typem serii i RPE w pierwszej i ostatniej serii. Nie mierzy zmęczenia. Słupki pokazują treningi dziennie. Siła wymaga 4 pierwszych serii. Trend używa kryteriów Coacha. Serie tygodniowe i dni aktywne wymagają pełnego okresu. Pominięte serie",
        )}
        : {p.missing}
      </p>
      {p.full && (
        <ShareCard
          title={title}
          demo={data.synthetic}
          note={t("Training days · 28 days", "Dni treningowe · 28 dni")}
          value={p.days + " / 28"}
        />
      )}
    </Card>
  );
}
export function Matrix({
  connectAvailable=false,
  data,
  id,
  findings,
  open,
}: {
  data: Dataset;
  connectAvailable?: boolean;
  id: string;
  findings: Finding[];
  open: (f: Finding, days: number) => void;
}) {
  const t = useWords(),
    [days, setDays] = useState(0),
    [filter, setFilter] = useState("all"),
    [zoom, setZoom] = useState(1);
  const rows = useMemo(() => {
    const end = Date.parse(data.workouts.at(-1)?.start ?? "");
    const source = days
      ? analyze({
          ...data,
          workouts: data.workouts.filter(
            (w) => Date.parse(w.start) > end - days * 86400000,
          ),
        }).findings
      : findings;
    return source.filter(
      (f) =>
        f.kind === "order" &&
        (filter === "all" ||
          (filter === "strong" ? level(f) === 3 : f.delta !== null)),
    );
  }, [days, data, findings, filter]);
  const cols = new Map(rows.map((f) => [f.factorId, f.factor])),
    names = new Map(rows.map((f) => [f.targetId, f.target]));
  const lookup = new Map(
    rows.map((f) => [JSON.stringify([f.targetId, f.factorId]), f]),
  );
  const focus = rows.filter((f) => f.targetId === id);
  const color = (x: number | null) =>
    x === null
      ? "#84939e"
      : x === 0
        ? "#ccd5e2"
        : x > 0
          ? "#62e6b1"
          : "#ef8989";
  return (
    <Card>
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <h2>{t("Interaction matrix", "Macierz zależności")}</h2>
        <select
          aria-label={t("Period", "Okres")}
          className="select"
          value={days}
          onChange={(e) => setDays(+e.target.value)}
        >
          {[0, 90, 180, 365].map((n) => (
            <option key={n} value={n}>
              {n ? n + "d" : t("All history", "Cała historia")}
            </option>
          ))}
        </select>
        <select
          aria-label={t("Evidence filter", "Filtr dowodów")}
          className="select"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">{t("All pairs", "Wszystkie pary")}</option>
          <option value="report">{t("6+ pairs", "6+ par")}</option>
          <option value="strong">{t("Strong evidence", "Mocne dowody")}</option>
        </select>
      </div>
      <p className="lead my-3">
        {t(
          "Rows = measured target; columns = preceding exercise. Select a value for evidence. Dashes mean no reported estimate. Dotted lines indicate weaker evidence. Order is not causation.",
          "Wiersze = ćwiczenie docelowe; kolumny = ćwiczenie poprzedzające. Wybierz wartość, aby zobaczyć dowody. Kreska oznacza brak oszacowania. Linia przerywana oznacza słabsze dowody. Kolejność nie dowodzi przyczyny.",
        )}
      </p>
      {data.synthetic && connectAvailable && <p className="tiny muted mb-3">{t("Example matrix. ", "Macierz przykładowa. ")}<a className="green underline" href="/connect">{t("Connect Hevy to see your own interaction matrix.", "Podłącz konto Hevy, żeby zobaczyć swoją macierz interakcji.")}</a></p>}
      {!rows.length ? (
        <p>
          {t(
            "No matches. Broaden the period or log both orders with similar reps.",
            "Brak dopasowań. Poszerz okres lub zapisz obie kolejności przy podobnej liczbie powtórzeń.",
          )}
        </p>
      ) : (
        <>
          <div className="matrix" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>{t("Target ↓ / Before →", "Cel ↓ / Przed →")}</th>
                  {[...cols].map(([key, name]) => (
                    <th scope="col" key={key}>{name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...names].map(([k, name]) => (
                  <tr key={k}>
                    <th scope="row">{name}</th>
                    {[...cols].map(([key, title]) => {
                      const f = lookup.get(JSON.stringify([k, key]));
                      return (
                        <td key={key}>
                          {f ? (
                            <button
                              style={{
                                color: color(f.delta),
                                background:
                                  color(f.delta) +
                                  (f.delta === null
                                    ? "09"
                                    : Math.abs(f.delta) > 3
                                      ? "35"
                                      : "18"),
                              }}
                              title={
                                title + " → " + name + " · n=" + f.pairs.length
                              }
                              aria-label={
                                title + " → " + name + " " + percent(f.delta) + " · " + f.pairs.length + " " + t("pairs", "par")
                              }
                              onClick={() => open(f, days)}
                            >
                              {percent(f.delta)}
                              <small>{f.pairs.length} {t("pairs","par")}</small>
                            </button>
                          ) : (
                            "—"
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {focus.length > 0 && (
            <>
              <label className="flex gap-2 my-3">
                {t("Zoom", "Powiększenie")}
                <input
                  type="range"
                  min="1"
                  max="2"
                  step=".25"
                  value={zoom}
                  onChange={(e) => setZoom(+e.target.value)}
                />
              </label>
              <div className="overflow-auto">
                <div style={{ width: zoom * 100 + "%", minWidth: 275 }}>
                  {focus.map((f) => (
                    <button
                      key={f.id}
                      className="edge"
                      onClick={() => open(f, days)}
                    >
                      <span>{f.factor}</span>
                      <span style={{ color: color(f.delta) }}>
                        {percent(f.delta)}
                        <i
                          style={{
                            borderTop:
                              Math.min(7, 1 + Math.abs(f.delta ?? 0)) +
                              "px " +
                              (level(f) === 3 ? "solid" : "dashed"),
                          }}
                        />
                        →
                      </span>
                      <span>{f.target}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </>
      )}
    </Card>
  );
}
function FriendComparison(){
 const t=useWords();
 const [mine,setMine]=useState(""),[friend,setFriend]=useState(""),[mineGoal,setMineGoal]=useState("strength"),[friendGoal,setFriendGoal]=useState("strength");
 const valid=(x:string)=>x.trim()!==""&&Number.isInteger(Number(x))&&Number(x)>=0&&Number(x)<=21;
 const goal=(v:string)=>v==="strength"?t("Strength","Siła"):v==="muscle"?t("Muscle growth","Budowa mięśni"):t("General fitness","Sprawność");
 return <Card><h2>{t("Compare with a friend","Porównaj ze znajomym")}</h2><p className="lead my-3">{t("Compare your self-reported training style, not strength rankings. Enter only values you both agree to share; nothing is imported from Hevy or saved.","Porównajcie deklarowany styl treningu, nie ranking siły. Wpiszcie wyłącznie informacje, które oboje chcecie udostępnić; nic nie jest pobierane z Hevy ani zapisywane.")}</p><div className="grid sm:grid-cols-2 gap-3">
 {([{title:t("You","Ty"),value:mine,set:setMine,g:mineGoal,sg:setMineGoal},{title:t("Friend","Znajomy"),value:friend,set:setFriend,g:friendGoal,sg:setFriendGoal}]).map(x=><div key={x.title} className="lab-note"><strong>{x.title}</strong><label className="block tiny muted mt-2">{t("Usual sessions / week","Zwykła liczba sesji / tydzień")}<input type="number" min={0} max={21} step={1} className="input w-full mt-1" value={x.value} onChange={e=>x.set(e.target.value)}/></label><label className="block tiny muted mt-2">{t("Main goal","Główny cel")}<select className="select w-full mt-1" value={x.g} onChange={e=>x.sg(e.target.value)}>{["strength","muscle","fitness"].map(g=><option key={g} value={g}>{goal(g)}</option>)}</select></label></div>)}
 </div>{valid(mine)&&valid(friend)&&<div className="lab-note mt-3" role="status"><p>{t("Difference in weekly sessions","Różnica sesji tygodniowo")}: {Math.abs(Number(mine)-Number(friend))}</p><p>{mineGoal===friendGoal?t("Same stated goal","Ten sam deklarowany cel"):t("Different stated goals","Różne deklarowane cele")}</p><p className="tiny muted">{t("Neither style is automatically better.","Żaden styl nie jest automatycznie lepszy.")}</p></div>}<Button className="mt-3" variant="outline" onClick={()=>{setMine("");setFriend("");setMineGoal("strength");setFriendGoal("strength");}}>{t("Clear comparison","Wyczyść porównanie")}</Button></Card>;
}
export function Community({
  data,
  ss,
  experiments,
  start,
  offline,
}: {
  offline: boolean;
  data: Dataset;
  ss: Session[];
  experiments: Experiment[];
  start: () => void;
}) {
  const t = useWords(),
    [msg, set] = useState("");
  const w = useMemo(
    () => weekly(data, ss, experiments),
    [data, ss, experiments],
  );
  return (
    <div className="dashboard-grid">
      <FriendComparison/>
      <Card>
        <div className="eyebrow">Community Lab</div>
        <h2 className="mt-4">
          {t(
            "Same exercises. Different order.",
            "Te same ćwiczenia. Inna kolejność.",
          )}
        </h2>
        <p className="lead my-3">
          {t(
            "Each person chooses two familiar exercises and tests the same sequence independently. A means target first, B means second. Keep effort and reps comparable.",
            "Każdy wybiera dwa znane ćwiczenia i osobno testuje tę samą sekwencję. A oznacza ćwiczenie docelowe przed drugim, B po nim. Zachowaj podobny wysiłek i powtórzenia.",
          )}
        </p>
        <strong className="green">A · B · B · A · B · A · A · B</strong>
        <p className="lead my-3">
          {t(
            "The invite contains only this protocol. No results or identities are shared.",
            "Zaproszenie zawiera tylko protokół. Wyniki i dane uczestników pozostają prywatne.",
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={start}>
            {t("Choose exercises", "Wybierz ćwiczenia")}
          </Button>
          {!offline && (
            <Button
              variant="outline"
              onClick={async () => {
                const link = location.origin + "/demo#order-lab";
                try {
                  await navigator.clipboard.writeText(link);
                  set(t("Invite copied", "Skopiowano zaproszenie"));
                } catch {
                  set(link);
                }
              }}
            >
              {t("Copy invite", "Kopiuj zaproszenie")}
            </Button>
          )}
        </div>
        <p role="status">{msg}</p>
      </Card>
      <Card>
        <h2>{t("Weekly review", "Raport tygodniowy")}</h2>
        {w ? (
          <>
            <p className="lead my-3">
              {t("7 days ending", "7 dni do")} {w.last.slice(0, 10)} UTC
            </p>
            <div className="big-number green">{w.count}</div>
            <p>
              {t("Workouts · previous week", "Treningi · poprzedni tydzień")}{" "}
              {w.previous ?? "—"}
            </p>
            <p>
              {t("Experiment steps recorded", "Zaliczone kroki eksperymentów")}{" "}
              · {w.accepted}
            </p>
            <p>
              {t("New L2+ comparisons", "Nowe porównania L2+")} ·{" "}
              {w.newlySupported.length}
            </p>
            {w.newlySupported.slice(0, 3).map((f) => (
              <p key={f.id}>
                {f.target} · {f.factor} · {percent(f.delta)}
              </p>
            ))}
            {w.eligible > 0 && (
              <p>
                {t("First sets without RPE", "Pierwsze serie bez RPE")} ·{" "}
                {w.missing}/{w.eligible}
              </p>
            )}
            {w.next ? (
              <p className="lab-note">
                {t(
                  "Continue the first open test with variant",
                  "Kontynuuj pierwszy otwarty test wariantem",
                )}{" "}
                {w.next}.
              </p>
            ) : w.missing > 0 ? (
              <p className="lab-note">
                {t(
                  "Log effort consistently for stricter comparisons.",
                  "Zapisuj RPE regularnie, aby uzyskać dokładniejsze porównania.",
                )}
              </p>
            ) : null}
            <p className="lead mt-3">
              {t(
                "Use My DNA to review changes. Export individual results from Evidence or the Lab.",
                "Sprawdź zmiany w Moim DNA. Eksportuj wyniki z dowodów lub laboratorium.",
              )}
            </p>
          </>
        ) : (
          t("Sync your first workout.", "Zsynchronizuj pierwszy trening.")
        )}
      </Card>
    </div>
  );
}
