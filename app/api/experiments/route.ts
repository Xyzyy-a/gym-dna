import { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { changeExperiments } from "@/lib/server/store";
import { session, json, csrf, errorResponse } from "@/lib/server/http";
export async function POST(req: NextRequest) {
  try {
    const rejected = csrf(req);
    if (rejected) return rejected;
    const s = session(req);
    const data = await req.json();
    if (
      !data ||
      typeof data.targetId !== "string" ||
      typeof data.factorId !== "string" ||
      data.targetId === data.factorId ||
      [data.targetId, data.factorId].some((x) => !x || x.length > 100) ||
      typeof data.name !== "string" ||
      !data.name.trim() ||
      (data.sessions !== undefined && data.sessions !== 4 && data.sessions !== 8) ||
      data.name.length > 100
    )
      return json({ error: "Invalid experiment." }, 400);
    const rows = await changeExperiments(s, (old) => {
      if (old.length >= 20) throw Error("Maximum experiments");
      return [
        ...old,
        {
          id: randomUUID(),
          targetId: data.targetId,
          factorId: data.factorId,
          name: data.name.trim(),
          createdAt: new Date().toISOString(),
          sequence: data.sessions === 4 ? ["A", "B", "A", "B"] : ["A", "B", "B", "A", "B", "A", "A", "B"],
        },
      ];
    });
    return json({ experiments: rows });
  } catch (e) {
    return errorResponse(e);
  }
}
export async function DELETE(req: NextRequest) {
  try {
    const rejected = csrf(req);
    if (rejected) return rejected;
    const s = session(req),
      id = req.nextUrl.searchParams.get("id");
    if (!id) return json({ error: "Missing experiment ID." }, 400);
    const rows = await changeExperiments(s, (old) =>
      old.filter((x) => x.id !== id),
    );
    return json({ experiments: rows });
  } catch (e) {
    return errorResponse(e);
  }
}

import { authorized } from "@/lib/server/store";
import { fetchDataset } from "@/lib/server/hevy";
import { experimentResults, sessions } from "@/lib/analytics";
import { decide, verdict } from "@/lib/decision";

export async function PATCH(req: NextRequest) {
  try {
    const blocked = csrf(req);
    if (blocked) return blocked;
    const s = session(req),
      body = await req.json();
    if (
      !body ||
      typeof body.id !== "string" ||
      typeof body.snapshot !== "string" ||
      body.snapshot.length > 64 ||
      !["apply", "dismiss", "reset", "extend"].includes(body.action)
    )
      return json({ error: "Invalid decision" }, 400);
    const rows = sessions(await authorized(s, (t) => fetchDataset(t)));
    const experiments = await changeExperiments(s, (old) => {
      const e = old.find((x) => x.id === body.id);
      if (!e) throw new RangeError();
      const r = experimentResults(e, rows);
      if (
        verdict(e, r).snapshot !== body.snapshot ||
        e.sequence.length !== body.length
      )
        throw new RangeError();
      const updated = decide(e, r, body.action, new Date().toISOString());
      return old.map((x) => (x === e ? updated : x));
    });
    return json({ experiments });
  } catch (err) {
    return err instanceof RangeError
      ? json(
          { error: "Your Hevy history changed during import. Sync again." },
          409,
        )
      : errorResponse(err);
  }
}
