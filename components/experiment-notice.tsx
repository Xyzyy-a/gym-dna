import { directionAgreement, percent } from "@/lib/analytics";
import type { ReviewedExperiment } from "@/lib/experiment-progress";
import { Button } from "./ui/button";

function recommendation(row: ReviewedExperiment, pl: boolean) {
  const { e, r, assessment, target, factor } = row;
  const order = (first: boolean) =>
    (first ? [target, factor] : [factor, target]).join(" → ");

  if (e.sequence.length === 4) {
    const delta = r.pilotDelta;
    if (delta === null) {
      return pl ? "Brak porównywalnych par z RPE." : "Insufficient comparable pairs with RPE.";
    }
    const matches = Math.abs(delta) >= 2 && directionAgreement(r.pairs, delta) === 1;
    const summary = (pl ? "Wstępny wynik B vs A: " : "Preliminary B vs A: ") + percent(delta) + ".";
    const preference = pl ? "Oba porównania wskazują kolejność " : "Both comparisons favor order ";
    const next = pl
      ? "Sprawdź cztery kolejne sesje przed zmianą reguły."
      : "Check four more sessions before changing your rule.";
    return [summary, matches && preference + order(delta < 0) + ".", next].filter(Boolean).join(" ");
  }

  if (!assessment.prefer) {
    return pl
      ? "Nie zmieniaj planu na podstawie tego niejednoznacznego testu."
      : "Do not change your routine based on this inconclusive test.";
  }
  const sequence = order(assessment.prefer === "A");
  return pl
    ? "Rozważ kolejność " + sequence + " po sprawdzeniu dowodów."
    : "Consider order " + sequence + " after reviewing the evidence.";
}

type Props = { row: ReviewedExperiment; pl: boolean; onReview: () => void };

export function ExperimentNotice({ row, pl, onReview }: Props) {
  if (!row.assessment.done || row.assessment.choice) return null;
  return (
    <section className="lab-note mb-4">
      <strong>
        {pl ? "Zaktualizowana rekomendacja po teście" : "Updated recommendation after test"} · {row.e.name}
      </strong>
      <p>{recommendation(row, pl)}</p>
      <Button variant="outline" size="sm" onClick={onReview}>
        {pl ? "Sprawdź wynik" : "Review result"}
      </Button>
    </section>
  );
}
