import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { GymDNA } from "@/components/gym-dna";

// The public entry point is the canonical judge sandbox, before hydration.
// A cookie is only a routing hint; the authenticated API still validates it.
export default async function Page({searchParams}: {
  searchParams: Promise<{connection?: string | string[]}>;
}) {
  const [jar, query] = await Promise.all([cookies(), searchParams]);
  if (!jar.get("__Host-dna_session")?.value && !jar.get("dna_session")?.value && !query.connection) {
    redirect("/demo");
  }
  return <GymDNA />;
}
