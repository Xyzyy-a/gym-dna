import {describe,it,expect} from "vitest";
import {translate,formatDate} from "../lib/i18n";
import {defaultSettings,generatePlan,planText,type PlanDraft} from "../lib/planner";
describe("PL/EN localization",()=>{
 it("defaults to unchanged English and translates Polish navigation",()=>{expect(translate("en","Plan Lab")).toBe("Plan Lab");expect(translate("pl","Plan Lab")).toBe("Kreator planów");});
 it("localizes dynamic observations and preserves numerical facts",()=>{expect(translate("pl","Bench Press after Incline Dumbbell Press")).toContain(" po ");expect(translate("pl","Bench Press · Possible plateau")).toContain("Możliwa stagnacja");expect(translate("pl","19 pairs favored the comparison condition; 0 favored the exposed condition. The rest were equal.")).toContain("19 par");});
 it("preserves unknown text and spaces",()=>{expect(translate("pl","My unique name")).toBe("My unique name");expect(translate("pl"," matched pairs · ")).toMatch(/^ .* $/);expect(translate("pl","Pair 19")).toBe("Para 19");});
 it("formats dates with locale, without changing UTC day",()=>{expect(formatDate("en","2026-12-20T23:59:00Z")).toBe("Dec 20");expect(formatDate("pl","2026-12-20T23:59:00Z")).toContain("20");expect(formatDate("pl","2026-12-20T23:59:00Z")).not.toContain("Dec");});
 it("exports a Polish draft without altering the plan",()=>{const p:PlanDraft={id:"test",name:"My plan",settings:defaultSettings,days:generatePlan(defaultSettings),updatedAt:"2026-12-20T00:00:00Z"};const original=JSON.stringify(p);expect(planText(p,"pl")).toContain("GYM DNA — szkic planu");expect(planText(p,"pl")).toContain("My plan");expect(planText(p)).toContain("GYM DNA — Plan Lab draft");expect(JSON.stringify(p)).toBe(original);});
});
