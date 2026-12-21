import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { demoData, demoExperiment } from "../lib/demo";
import { experimentResults, sessions } from "../lib/analytics";
import { verdict } from "../lib/decision";
const store = vi.hoisted(() => ({
  changeExperiments: vi.fn(),
  authorized: vi.fn(),
}));
vi.mock("../lib/server/store", () => ({
  ...store,
  AuthError: class extends Error {},
}));
import { PATCH, POST } from "../app/api/experiments/route";
const e = { ...demoExperiment, createdAt: "2001-01-01T00:00:00.000Z" };
const r = experimentResults(e, sessions(demoData));
const base = {
  id: e.id,
  action: "dismiss",
  snapshot: verdict(e, r).snapshot,
  length: 8,
};
const req = (
  data: unknown = base,
  origin = "https://gym-dna.example",
  cookie = true,
) =>
  new NextRequest("https://gym-dna.example/api/experiments", {
    method: "PATCH",
    headers: {
      origin,
      "Content-Type": "application/json",
      ...(cookie ? { cookie: "__Host-dna_session=session-test" } : {}),
    },
    body: JSON.stringify(data),
  });
beforeEach(() => {
  for (const [k, v] of Object.entries({
    APP_URL: "https://gym-dna.example",
    HEVY_CLIENT_ID: "test",
    HEVY_CLIENT_SECRET: "test",
    DATABASE_URL: "test",
    TOKEN_ENCRYPTION_KEY: "test",
    PRIVACY_OPERATOR: "test",
    PRIVACY_CONTACT: "test",
    PRIVACY_PROVIDERS: "test",
    PRIVACY_LEGAL_BASIS: "test",
  }))
    vi.stubEnv(k, v);
  store.authorized.mockResolvedValue(demoData);
  store.changeExperiments.mockImplementation(async (_s, mutate) => mutate([e]));
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});
it("rejects foreign origin and missing credentials", async () => {
  expect((await PATCH(req(base, "https://external.invalid"))).status).toBe(403);
  expect((await PATCH(req(base, undefined, false))).status).toBe(401);
  expect(store.changeExperiments).not.toHaveBeenCalled();
});
it("blocks stale evidence and unknown experiment IDs", async () => {
  expect((await PATCH(req({ ...base, snapshot: "forged" }))).status).toBe(409);
  expect((await PATCH(req({ ...base, id: "other-user" }))).status).toBe(409);
});
it("saves a decision against fresh evidence only", async () => {
  const response = await PATCH(req());
  expect(response.status).toBe(200);
  expect((await response.json()).experiments[0].decision.choice).toBe(
    "dismiss",
  );
});

it("creates four-session pilot without changing default eight-session protocol", async () => {
 const payload={targetId:"bench",factorId:"triceps",name:"Order test"};
 for(const [length,sequence] of [[4,["A","B","A","B"]],[8,["A","B","B","A","B","A","A","B"]]] as const){
  const res=await POST(req({...payload,sessions:length}));
  expect(res.status).toBe(200);
  expect((await res.json()).experiments.at(-1).sequence).toEqual(sequence);
 }
 expect((await POST(req({...payload,sessions:5}))).status).toBe(400);
});
