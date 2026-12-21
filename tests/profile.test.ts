import { expect, it } from "vitest";
import { demoData, demoExperiment } from "../lib/demo";
import { analyze } from "../lib/analytics";
import { fingerprint, weekly, level } from "../lib/profile";
const a = analyze(demoData);
it("leaves missing history unknown", () => {
  const data = { ...demoData, workouts: [] };
  expect(fingerprint(data, [], "bench")).toMatchObject({
    full: false,
    strength: null,
    trend: null,
  });
  expect(weekly(data, [], [])).toBeNull();
});
it("anchors windows at the last log, never the system date", () => {
  const p = fingerprint(demoData, a.sessions, "bench", 30);
  const now = fingerprint(demoData, a.sessions, "bench");
  expect(now.end - p.end).toBe(30 * 86400000);
  expect(now.buckets.reduce((a, b) => a + b)).toBe(now.workouts);
  expect(weekly(demoData, a.sessions, [demoExperiment])!.count).toBe(
    now.buckets.slice(-7).reduce((a, b) => a + b),
  );
  expect(fingerprint(demoData, a.sessions, "bench")).toEqual(now);
  expect(
    level({ ...a.findings[0], status: "Insufficient data", delta: null }),
  ).toBe(1);
});
