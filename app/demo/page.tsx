import { GymDNA } from "@/components/gym-dna";

export const metadata = { title: "GYM DNA · Synthetic sandbox" };

// Never fetch account status or history in the judge sandbox.
export default function DemoPage() {
  return <GymDNA offline judge />;
}
