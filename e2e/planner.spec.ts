import {test,expect} from "@playwright/test";
test("plan generator, editing, export, storage and deletion",async({page})=>{
 await page.goto("/");await page.getByRole("button",{name:"Build a plan"}).click();
 await expect(page.getByRole("heading",{name:"Plan Lab",exact:true})).toBeVisible();
 await page.locator(".planner-goals").getByRole("button",{name:"Strength",exact:false}).first().click();
 await page.getByRole("combobox",{name:"Experience",exact:true}).selectOption("intermediate");
 await page.getByRole("combobox",{name:"Training days",exact:true}).selectOption("4");
 await page.getByRole("button",{name:"Generate draft"}).click();
 await expect(page.getByRole("heading",{name:"Strength · 4 days"})).toBeVisible();
 await page.getByRole("textbox",{name:"Plan name"}).fill("My strength draft");
 await page.getByRole("spinbutton",{name:"Sets for exercise 1"}).fill("8");
 await expect(page.getByText("Check all fields",{exact:false})).toBeVisible();
 await expect(page.getByRole("button",{name:"Save plan draft"})).toBeDisabled();
 await page.getByRole("spinbutton",{name:"Sets for exercise 1"}).fill("3");
 await page.getByRole("button",{name:"Move exercise 1 down"}).click();
 await page.getByRole("button",{name:"Remove exercise 1"}).click();
 await page.getByRole("combobox",{name:"Add exercise",exact:true}).selectOption("dead_bug");
 await page.getByRole("button",{name:"Add exercise to session"}).click();
 await page.getByRole("checkbox").check();
 await page.getByRole("button",{name:"Save plan draft"}).click();
 await expect(page.getByText("Plan draft saved. Your Hevy routines have not changed.")).toBeVisible();
 const download=page.waitForEvent("download");await page.getByRole("button",{name:"Export draft"}).click();expect((await download).suggestedFilename()).toBe("GYM-DNA-plan.txt");
 await page.getByRole("button",{name:"Overview",exact:true}).click();
 await page.getByRole("button",{name:"Plan Lab",exact:true}).click();
 await page.getByRole("button",{name:"Open plan My strength draft"}).click();
 await expect(page.getByRole("textbox",{name:"Plan name"})).toHaveValue("My strength draft");
 await page.getByRole("button",{name:"Delete plan My strength draft"}).click();
 await page.getByRole("button",{name:"Confirm delete"}).click();
 await expect(page.getByText("No saved drafts yet.")).toBeVisible();
});
test("bodyweight novice plan exposes limitations and caps available days",async({page})=>{
 await page.goto("/");await page.getByRole("button",{name:"Build a plan"}).click();
 await expect(page.getByRole("combobox",{name:"Training days"}).locator("option")).toHaveCount(2);
 await page.getByRole("combobox",{name:"Equipment",exact:true}).selectOption("bodyweight");
 await page.getByRole("button",{name:"Generate draft"}).click();
 await expect(page.getByText("Review missing or limited patterns:",{exact:false})).toBeVisible();
 await expect(page.getByText("Limited unloaded substitute",{exact:false}).first()).toBeVisible();
 await expect(page.getByRole("combobox",{name:"Exercise 1",exact:true}).locator("option",{hasText:"Barbell squat"})).toHaveCount(0);
});
test("planner links a specific logged movement to Coach (no inferred mapping)",async({page})=>{
 await page.goto("/");await page.getByRole("button",{name:"Coach demo",exact:true}).click();
 await page.getByRole("button",{name:"Plan Lab",exact:true}).click();
 await page.locator(".planner-goals").getByRole("button",{name:"Strength",exact:false}).first().click();
 await page.getByRole("combobox",{name:"Experience",exact:true}).selectOption("intermediate");
 await page.getByRole("combobox",{name:"Training days",exact:true}).selectOption("4");
 await page.getByRole("button",{name:"Generate draft"}).click();
 await page.getByText("Link to logged exercise (optional)",{exact:true}).first().click();
 await page.getByRole("combobox",{name:"Hevy link for exercise 1"}).selectOption("bench");
 await expect(page.getByText("Bench Press: Possible plateau",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Review in Coach"}).click();
 await expect(page.getByRole("heading",{name:"DNA Coach",exact:true})).toBeVisible();
 await expect(page.getByRole("combobox",{name:"Coach focus exercise"})).toHaveValue("bench");
});
test("planner mobile at narrow and tablet widths, no uncaught errors",async({page})=>{
 const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
 for(const width of [320,390,768,1024]){
  await page.setViewportSize({width,height:844});await page.goto("/");await page.getByRole("button",{name:"Build a plan"}).click();
  await expect(page.getByRole("heading",{name:"Plan Lab",exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.getByRole("combobox",{name:"Equipment",exact:true}).selectOption("dumbbells");await page.getByRole("button",{name:"Generate draft"}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
 expect(errors).toEqual([]);
});
test("capture Plan Lab screenshots",async({page})=>{
 test.skip(!process.env.CAPTURE_SCREENSHOTS,"Optional screenshot capture");
 await page.setViewportSize({width:1440,height:1040});await page.goto("/");await page.getByRole("button",{name:"Build a plan"}).click();await page.waitForTimeout(300);
 await page.screenshot({path:"docs/screenshots/09-planner.png",animations:"disabled"});
 await page.getByRole("heading",{name:"Weekly movement coverage"}).scrollIntoViewIfNeeded();
 await page.screenshot({path:"docs/screenshots/10-planner-audit.png",animations:"disabled"});
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:"docs/screenshots/11-planner-mobile.png",animations:"disabled"});
});
