import {test,expect} from "@playwright/test";
import {demoData} from "../lib/demo";
test("judge can run a new experiment start to finish, including no effect and incompatible sessions",async({page})=>{
 await page.goto("/");
 await page.getByRole("button",{name:"Design a two-variant test",exact:true}).click();
 await expect(page.getByLabel("Protocol length")).toHaveValue("4");
 await page.getByLabel("Protocol length").selectOption("8");
 await page.getByRole("textbox",{name:"Hypothesis name"}).fill("Judge rehearsal");
 await page.getByRole("button",{name:"Save experiment"}).click();
 const card=page.locator(".panel").filter({has:page.getByRole("heading",{name:"Judge rehearsal",exact:true})});
 await expect(card.getByText("0/8 sessions",{exact:true})).toBeVisible();
 for(let i=1;i<=8;i++){await card.getByRole("button",{name:"Simulate next workout",exact:true}).click();await expect(card.getByText(i+"/8 sessions",{exact:true})).toBeVisible();}
 await expect(card.getByText("Variant A had higher observed output",{exact:true})).toBeVisible();
 await expect(card.getByText("4 / 4",{exact:true})).toBeVisible();
 await expect(card.getByRole("button",{name:"Simulate next workout",exact:true})).toBeDisabled();
 await card.getByRole("combobox",{name:"Simulation scenario"}).selectOption("equal");await card.getByRole("button",{name:"Simulate all eight"}).click();await expect(card.getByText("Small observed difference",{exact:true})).toBeVisible();
 await card.getByRole("combobox",{name:"Simulation scenario"}).selectOption("reverse");await card.getByRole("button",{name:"Simulate all eight"}).click();await expect(card.getByText("Variant B had higher observed output",{exact:true})).toBeVisible();
 await card.getByRole("combobox",{name:"Simulation scenario"}).selectOption("unmatched");await card.getByRole("button",{name:"Simulate all eight"}).click();await expect(card.getByText("Sequence complete, result inconclusive",{exact:true})).toBeVisible();await expect(card.getByText("0 / 4",{exact:true})).toBeVisible();
 await card.getByRole("button",{name:"Return to example history"}).click();await expect(card.getByText("0/8 sessions",{exact:true})).toBeVisible();
});
test("Polish simulation controls, result, isolation and mobile",async({page})=>{
 await page.setViewportSize({width:320,height:844});await page.goto("/");
 await page.getByRole("combobox",{name:"Language",exact:true}).selectOption("pl");
 await page.getByRole("button",{name:"Zaplanuj test dwóch wariantów",exact:true}).click();
 await expect(page.getByLabel("Liczba sesji")).toHaveValue("4");
 await page.getByLabel("Liczba sesji").selectOption("8");
 await page.getByRole("button",{name:"Zapisz eksperyment",exact:true}).click();
 const card=page.locator(".panel").filter({has:page.getByText("0/8 sesji",{exact:true})});
 await card.getByRole("button",{name:"Symuluj wszystkie osiem",exact:true}).click();
 await expect(page.getByText("Wariant A miał wyższe zaobserwowane wyniki",{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 await page.getByRole("button",{name:"Otwórz menu"}).click();await page.getByRole("button",{name:"Pulpit",exact:true}).click();
 await expect(page.getByText(String(demoData.workouts.length),{exact:true})).toBeVisible();
});
test("mock connected account hides simulation; loss of authorization clears its data",async({page})=>{
 await page.context().addCookies([{name:"dna_session",value:"mock-route-only",url:"http://127.0.0.1:3000"}]);
 await page.route("**/api/status",route=>route.fulfill({json:{configured:true,connected:true,username:"Synthetic test identity"}}));
 const mockLive={...demoData,synthetic:false,workouts:demoData.workouts.map(w=>({...w,title:"Mock private workout"}))};
 let calls=0;
 await page.route("**/api/data",route=>{calls++;return calls===1?route.fulfill({json:{data:mockLive,experiments:[],plans:[]}}):route.fulfill({status:401,json:{error:"Hevy connection ended. Connect again to continue."}});});
 await page.goto("/");await expect(page.getByText("HEVY CONNECTED",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Experiment Lab",exact:true}).click();
 await expect(page.getByRole("button",{name:"Simulate all eight"})).toHaveCount(0);
 await page.getByRole("button",{name:"Sync",exact:true}).click();
 await expect(page.getByText("SYNTHETIC DEMO",{exact:true})).toBeVisible();
 await expect(page.getByText("Mock private workout",{exact:false})).toHaveCount(0);
 await expect(page.getByText("Hevy connection ended. Connect again to continue.",{exact:true})).toBeVisible();
});
