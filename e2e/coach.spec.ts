import {test,expect} from "@playwright/test";
test("synthetic Coach: plateau, decline, progress, exact evidence, and alternatives",async({page})=>{
 await page.goto("/");
 await page.getByRole("button",{name:"Coach demo",exact:true}).click();
 await expect(page.getByRole("heading",{name:"DNA Coach",exact:true})).toBeVisible();
 await expect(page.getByText("Possible plateau",{exact:true})).toBeVisible();
 await expect(page.getByText("Lower logged output",{exact:true})).toBeVisible();
 await expect(page.getByText("Progressing",{exact:true}).last()).toBeVisible();
 await page.locator("details.coach-trend").filter({hasText:"Bench Press"}).locator("summary").click();
 await expect(page.getByRole("columnheader",{name:"Weight × reps"})).toBeVisible();
 await page.getByRole("combobox",{name:"Coach focus exercise"}).selectOption("bench");
 await page.getByRole("button",{name:"Should I change an exercise?"}).click();
 await expect(page.getByRole("heading",{name:"Exercise alternatives",exact:true})).toBeVisible();
 await expect(page.locator("article").getByText("Incline Dumbbell Press",{exact:true}).first()).toBeVisible();
 await expect(page.getByText("Local evidence mode",{exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Prioritize with AI"})).toHaveCount(0);
});
test("Coach question routing in Polish, unsupported questions and no evidence",async({page})=>{
 await page.goto("/");await page.getByRole("button",{name:"Coach demo",exact:true}).click();
 await page.getByRole("combobox",{name:"Coach focus exercise"}).selectOption("bench");
 await page.getByRole("textbox",{name:"Your question"}).fill("Czy progres stanął?");
 await page.getByRole("button",{name:"Analyze question"}).click();
 await expect(page.getByRole("heading",{name:"Progress",exact:true})).toBeVisible();
 await expect(page.getByRole("heading",{name:"Bench Press · Possible plateau"}).first()).toBeVisible();
 await page.getByRole("textbox",{name:"Your question"}).fill("What is my train ticket?");
 await page.getByRole("button",{name:"Analyze question"}).click();
 await expect(page.getByRole("heading",{name:"Question not supported"})).toBeVisible();
 await page.getByRole("button",{name:"What order should I test?"}).click();
 await expect(page.getByText("There is not enough supported evidence", {exact:false})).toBeVisible();
});
test("Coach order suggestion links to evidence and starts an experiment",async({page})=>{
 await page.goto("/");await page.getByRole("button",{name:"Open coach",exact:false}).click();
 await page.getByRole("combobox",{name:"Coach focus exercise"}).selectOption("bench");
 await page.getByRole("combobox",{name:"Recommendation category"}).selectOption("order");
 await page.getByRole("button",{name:"View evidence"}).first().click();
 await expect(page.getByRole("heading",{name:"Evidence log"})).toBeVisible();
 await page.getByRole("button",{name:"DNA Coach",exact:true}).click();
 await page.getByRole("combobox",{name:"Coach focus exercise"}).selectOption("bench");
 await page.getByRole("combobox",{name:"Recommendation category"}).selectOption("order");
 await page.getByRole("button",{name:"Plan test"}).first().click();
 await expect(page.getByRole("heading",{name:"Create order experiment"})).toBeVisible();
 await page.getByRole("button",{name:"Save experiment"}).click();
 await expect(page.getByText("0/8 sessions",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"DNA Coach",exact:true}).click();
 await page.getByRole("button",{name:"Did a tested change help?"}).click();
 await expect(page.getByRole("heading",{name:"Check experiments",exact:true})).toBeVisible();
 await expect(page.getByText("No result is available until four comparable pairs exist.",{exact:false}).first()).toBeVisible();
});
test("Coach mobile narrow and tablet, no overflow and no client errors",async({page})=>{
 const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
 for(const width of [320,390,768,1024]){
  await page.setViewportSize({width,height:844});await page.goto("/");
  await page.getByRole("button",{name:"Coach demo",exact:true}).click();
  await expect(page.getByRole("heading",{name:"DNA Coach",exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.getByRole("button",{name:"Has my progress stalled?"}).click();
  await expect(page.getByRole("heading",{name:"Progress",exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
 expect(errors).toEqual([]);
});
test("capture Coach screenshots",async({page})=>{
 test.skip(!process.env.CAPTURE_SCREENSHOTS,"Optional screenshot capture");
 await page.setViewportSize({width:1440,height:1040});await page.goto("/");await page.getByRole("button",{name:"Coach demo",exact:true}).click();
 await page.getByRole("combobox",{name:"Coach focus exercise"}).selectOption("bench");
 await page.getByRole("button",{name:"Has my progress stalled?"}).click();
 await page.waitForTimeout(300);
 await page.screenshot({path:"docs/screenshots/06-coach.png",animations:"disabled"});
 await page.getByRole("heading",{name:"Progress audit"}).scrollIntoViewIfNeeded();
 await page.locator("details.coach-trend").filter({hasText:"Bench Press"}).locator("summary").click();
 await page.screenshot({path:"docs/screenshots/07-coach-evidence.png",animations:"disabled"});
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:"docs/screenshots/08-coach-mobile.png",animations:"disabled"});
});
