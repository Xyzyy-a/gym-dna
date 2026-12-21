import {test,expect} from "@playwright/test";
import {returnDemoData} from "../lib/demo";
test("return demo shows an archival reference and drills into actual evidence",async({page})=>{
 await page.goto("/");
 await page.getByRole("button",{name:"Return demo",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Your history doesn't reset"})).toBeVisible();
 const card=page.locator(".history-bridge");
 await expect(card.getByText("91d",{exact:true})).toBeVisible();
 await expect(card.getByText("85 kg × 5",{exact:true})).toBeVisible();
 await expect(card.getByText("Gap in eligible logs")).toBeVisible();
 await card.getByRole("button",{name:"Inspect this workout",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Workout autopsy"})).toBeVisible();
 await expect(page.locator(".history-bridge")).toBeVisible();
});
test("Polish sparse demo fits a narrow mobile viewport",async({page})=>{
 await page.setViewportSize({width:320,height:844});await page.goto("/");
 await page.getByRole("combobox",{name:"Language",exact:true}).selectOption("pl");
 await page.getByRole("button",{name:"Demo powrotu",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Twoja historia się nie zeruje"})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
test("live sparse snapshot uses its own archive, with no synthetic scenario controls",async({page})=>{
 await page.context().addCookies([{name:"dna_session",value:"mock-route-only",url:"http://127.0.0.1:3000"}]);
 await page.route("**/api/status",route=>route.fulfill({json:{configured:true,connected:true,username:"Test identity"}}));
 await page.route("**/api/data",route=>route.fulfill({json:{data:{...returnDemoData,synthetic:false,workouts:returnDemoData.workouts.map(w=>({...w,title:"Mock archive"}))},experiments:[],plans:[]}}));
 await page.goto("/");
 await expect(page.getByText("HEVY CONNECTED",{exact:true})).toBeVisible();
 await expect(page.locator(".history-bridge").getByText("Mock archive",{exact:true}).first()).toBeVisible();
 await expect(page.getByRole("button",{name:"Return demo",exact:true})).toHaveCount(0);
});
