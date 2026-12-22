import {example} from "./navigation";
import {test,expect} from "@playwright/test";
import {stableDemoData} from "../lib/demo";
test("fixed order offers a same-load result and an actionable test",async({page})=>{
 await page.goto("/");await example(page,"Fixed routine demo");
 const c=page.locator(".load-review");await expect(c).toContainText("At the same weight");await expect(c).toContainText("RPE missing");await expect(c.locator(".load-bar")).toHaveCount(6);
 await page.getByRole("button",{name:"Compare two orders"}).click();
 await page.getByRole("button",{name:"Save experiment"}).click();
 await page.getByRole("combobox",{name:"Simulation scenario"}).selectOption("unmatched");await page.getByRole("button",{name:"Simulate all eight"}).click();
 await page.getByText("Why are sessions unpaired?",{exact:false}).click();await expect(page.getByText("Reps differ by more than one",{exact:true})).toHaveCount(8);
});
test("evidence search cannot show stale findings",async({page})=>{
 await page.goto("/");await page.getByRole("button",{name:"Explore evidence"}).click();
 const search=page.getByRole("textbox",{name:"Search findings"});await search.fill("barbell squat");
 await expect(page.getByRole("heading",{name:/Barbell Squat/}).first()).toBeVisible();
 await search.fill("missing exercise 98765");await expect(page.getByText("No findings.",{exact:true})).toBeVisible();
 await expect(page.getByText("Evidence log",{exact:true})).toHaveCount(0);
});
for(const n of [0,1,3])test("connected short history "+n,async({page})=>{
 await page.context().addCookies([{name:"dna_session",value:"mock-route-only",url:"http://127.0.0.1:3000"}]);
 await page.route("**/api/status",route=>route.fulfill({json:{connected:true,configured:true}}));
 await page.route("**/api/data",route=>route.fulfill({json:{data:{...stableDemoData,synthetic:false,workouts:stableDemoData.workouts.slice(0,n)},experiments:[],plans:[]}}));
 await page.goto("/");await expect(page.getByText("HEVY CONNECTED",{exact:true})).toBeVisible();
 if(n===0)await expect(page.getByText("How to get a first comparison")).toBeVisible();
 else await expect(page.locator(".load-review")).toContainText("Comparable earlier sessions");
 await expect(page.getByText("Repeated direction",{exact:true})).toHaveCount(0);
 await expect(page.locator("body")).not.toContainText("NaN");
});
