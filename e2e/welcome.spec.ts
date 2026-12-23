import {test,expect} from "@playwright/test";
test("welcome guide is clear, bilingual, optional and preserves connection access",async({page})=>{
 await page.setViewportSize({width:320,height:844});
 await page.goto("/");
 const guide=page.getByRole("region",{name:"Introduction to GYM DNA"});
 await expect(guide).toContainText("Connect Hevy → review a finding");
 await guide.getByText("What does each section do?",{exact:true}).click();
 await expect(guide.getByText("Possible plateaus, recommendations and training plans.",{exact:true})).toBeVisible();
 await expect(page.getByRole("region",{name:"Data source"}).getByRole("link",{name:"Analyze my workouts"})).toHaveAttribute("href","/connect");
 await page.getByRole("combobox",{name:"Language",exact:true}).selectOption("pl");
 const polish=page.getByRole("region",{name:"Wprowadzenie do GYM DNA"});
 await expect(polish).toContainText("Połącz Hevy → sprawdź odkrycie");
 await expect(polish.getByText("Wykrywanie możliwej stagnacji, rekomendacje i plany.")).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 await polish.getByText("Do czego służą zakładki?",{exact:true}).click();
 await expect(polish.getByText("Wykrywanie możliwej stagnacji, rekomendacje i plany.")).not.toBeVisible();
 await page.getByRole("button",{name:"Otwórz menu"}).click();
 await page.getByRole("button",{name:"Laboratorium eksperymentów",exact:true}).click();
 await expect(polish).toHaveCount(0);
});

test("mobile navigation closes on Escape and restores focus",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto("/demo");
 const trigger=page.getByRole("button",{name:"Open navigation"});
 await trigger.click();
 await expect(page.getByRole("button",{name:"Overview",exact:true})).toBeVisible();
 await page.keyboard.press("Escape");
 await expect(trigger).toBeFocused();
 await expect(trigger).toHaveAttribute("aria-expanded","false");
});
test("import summary separates workout count from eligible sets",async({page})=>{
 const {stableDemoData}=await import("../lib/demo");
 await page.context().addCookies([{name:"dna_session",value:"mock",url:"http://127.0.0.1:3000"}]);
 await page.route("**/api/status",r=>r.fulfill({json:{connected:true,configured:true}}));
 await page.route("**/api/data",r=>r.fulfill({json:{data:{...stableDemoData,synthetic:false,workouts:stableDemoData.workouts.slice(0,3)},experiments:[],plans:[]}}));
 await page.goto("/");
 const summary=page.getByTestId("import-summary");
 await expect(summary).toContainText("Workouts from Hevy · 3");
 await expect(summary).toContainText("Sessions for strength analysis");
 await expect(summary).toContainText("too few comparable pairs");
 await expect(page.getByTestId("sparse-next")).toContainText("then sync Hevy");
 await expect(page.getByText("Try the 45-second demo")).toHaveCount(0);
 await expect(page.getByText("How to start?",{exact:true})).toHaveCount(0);
 await page.getByRole("combobox",{name:"Language",exact:true}).selectOption("pl");
 await expect(summary).toContainText("Treningi z Hevy · 3");
 await expect(summary).toContainText("Brakuje porównywalnych par");
});
