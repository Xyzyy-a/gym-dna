// Version bumps are required whenever the consent purpose or data scope materially changes.
export const CONSENT_VERSION = "2026-12-21-v1";
export const consentCopy = {
 en: {
  title:"Connect your Hevy account",intro:"Your consent is optional. You can use the synthetic demo without sharing any data.",
  details:"GYM DNA will read your workout history and exercise templates, process them to produce personal training comparisons, and store your account identity, encrypted OAuth tokens, and any saved experiment or plan drafts. Workout history is processed in memory. No workouts are changed.",
  consent:"I explicitly consent to GYM DNA processing my Hevy workout and exercise data, including information that may reveal aspects of my health, for my personal training analysis, experiments and plan drafts.",
  withdrawal:"You can withdraw consent at any time using Disconnect and delete in Settings and revoke access in Hevy. Withdrawal does not affect the lawfulness of processing before withdrawal. The synthetic demo remains available.",
  privacy:"Read the privacy notice",operator:"Data controller",continue:"No data is imported until Hevy authorization succeeds.",action:"Consent and connect with Hevy",decline:"Continue with synthetic demo",unavailable:"Live authorization is not configured for this deployment."
 },
 pl: {
  title:"Połącz konto Hevy",intro:"Zgoda jest dobrowolna. Z demonstracji na danych syntetycznych możesz korzystać bez udostępniania danych.",
  details:"GYM DNA odczyta historię treningów i szablony ćwiczeń, aby przygotować indywidualne porównania, oraz zapisze identyfikator konta, zaszyfrowane tokeny OAuth i zapisane przez Ciebie eksperymenty oraz szkice planów. Historia treningów jest przetwarzana w pamięci. Treningi nie są modyfikowane.",
  consent:"Wyrażam wyraźną zgodę na przetwarzanie przez GYM DNA moich danych o treningach i ćwiczeniach z Hevy, w tym informacji, które mogą ujawniać aspekty mojego zdrowia, w celu osobistej analizy treningów, eksperymentów i szkiców planów.",
  withdrawal:"Zgodę możesz wycofać w każdej chwili przez Odłącz i usuń w ustawieniach oraz cofnięcie dostępu w Hevy. Wycofanie nie wpływa na zgodność z prawem wcześniejszego przetwarzania. Tryb demonstracyjny pozostaje dostępny.",
  privacy:"Przeczytaj informację o prywatności",operator:"Administrator danych",continue:"Import danych rozpocznie się dopiero po autoryzacji w Hevy.",action:"Wyraź zgodę i połącz z Hevy",decline:"Wróć do trybu demonstracyjnego",unavailable:"Autoryzacja nie została skonfigurowana w tym wdrożeniu."
 }
} as const;
export function isCurrentConsentState(state:string|undefined|null){
 return typeof state==="string" && /^[A-Za-z0-9_-]{43}\./.test(state) && state.split(".")[1]===CONSENT_VERSION && state.split(".").length===2;
}
export function acceptsConsent(form:FormData){
 const consent=form.getAll("consent"),versions=form.getAll("consent_version");
 return consent.length===1 && consent[0]==="yes" && versions.length===1 && versions[0]===CONSENT_VERSION;
}
