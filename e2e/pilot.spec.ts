import {test,expect} from "@playwright/test";
test("four-session journey from evidence to coach and private sharing",async({page})=>{
 await page.goto("/demo");
 await expect(page.locator("footer .status-pill")).toHaveText("SYNTHETIC DEMO");
 await expect(page.locator(".topbar .status-pill")).toHaveCount(0);
 await page.getByRole("button",{name:"Explore evidence"}).click();
 await page.getByRole("button",{name:"Start 4-session pilot"}).click();
 await page.getByRole("button",{name:"Save experiment"}).click();
 await page.getByRole("button",{name:"Simulate all four"}).click();
 await expect(page.getByText("Four-session pilot completed")).toBeVisible();
 await expect(page.getByText(/Preliminary B vs A/)).toContainText("-5.0%");
 await page.getByRole("button",{name:"DNA Coach",exact:true}).click();
 await expect(page.getByText(/Updated recommendation after test/)).toBeVisible();
 await page.getByRole("button",{name:"Community",exact:true}).click();
 const fields=page.getByLabel("Usual sessions / week");
 await fields.nth(0).fill("3");await fields.nth(1).fill("5");
 await expect(page.getByText("Difference in weekly sessions: 2")).toBeVisible();
 await page.getByRole("button",{name:"Clear comparison"}).click();
 await expect(page.getByText("Difference in weekly sessions: 2")).toHaveCount(0);
});
test("matrix header and cells follow target by predecessor orientation",async({page})=>{
 await page.goto("/demo");
 await page.getByRole("button",{name:"Interference Map",exact:true}).click();
 const cell=page.locator(".matrix tbody button").first();
 const text=await cell.getAttribute("title");
 const axes=await cell.evaluate(el=>{const td=el.closest("td")!;const tr=td.parentElement!;return [tr.querySelector("th")!.textContent,td.closest("table")!.querySelectorAll("thead th")[(td as HTMLTableCellElement).cellIndex].textContent]});
 expect(text).toContain(axes[1]+" → "+axes[0]);
});

test("judge demo links to OAuth, shows calculated reference and evidence scale",async({page})=>{
 await page.goto("/demo");
 await expect(page.getByRole("link",{name:"Analyze my workouts"})).toHaveAttribute("href","/connect");
 await expect(page.locator("footer")).toContainText("fictional showcase");
 await expect(page.locator(".hero-card")).toContainText(/Typical variability.*control pairs/);
 await page.getByRole("button",{name:"Explore evidence"}).click();
 await expect(page.getByText("Log RPE",{exact:true})).toHaveCount(4);
 await page.getByText("Evidence scale L1–L5",{exact:true}).click();
 await expect(page.getByText(/L5 requires a second L4 test/)).toBeVisible();
 await page.getByRole("link",{name:"Connect Hevy",exact:true}).click();
 await expect(page).toHaveURL(/\/connect$/);
});

test("configured guest landing routes to canonical judge demo and never imports account data",async({page})=>{
 let dataCalls=0;
 await page.route("**/api/status",route=>route.fulfill({json:{configured:true,connected:false}}));
 await page.route("**/api/data",route=>{dataCalls++;return route.fulfill({status:401,json:{error:"Not connected"}})});
 await page.goto("/");
 await expect(page).toHaveURL(/\/demo$/);
 await expect(page.getByRole("link",{name:"Analyze my workouts"})).toBeVisible();
 await expect(page.locator(".matrix")).toContainText("-4.8%");
 await expect(page.locator(".matrix")).toContainText("+1.2%");
 await expect(page.locator(".matrix")).toContainText("-0.5%");
 expect(dataCalls).toBe(0);
});
test("OAuth cancellation stays visible instead of redirecting away",async({page})=>{
 await page.route("**/api/status",route=>route.fulfill({json:{configured:true,connected:false}}));
 await page.goto("/?connection=cancelled");
 await expect(page.getByRole("alert").filter({hasText:"Hevy authorization was cancelled"})).toBeVisible();
 await expect(page.getByRole("link",{name:"Open judge demo"})).toBeVisible();
});

test("anonymous root redirects on the server even with JavaScript disabled",async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false});
 const page=await context.newPage();
 await page.goto("/");
 await expect(page).toHaveURL(/\/demo$/);
 await expect(page.locator("main")).toContainText("Your training fingerprint");
 await expect(page.locator(".matrix")).toContainText("-4.8%");
 await expect(page.getByRole("link",{name:"Analyze my workouts"})).toHaveAttribute("href","/connect");
 await context.close();
});

test("judge homepage exposes four concrete sessions and account consent in settings",async({page})=>{
 await page.goto("/");
 const plan=page.getByRole("region",{name:"Four-session plan"});
 await expect(plan.getByRole("listitem")).toHaveCount(4);
 await expect(plan.getByRole("listitem").nth(0)).toContainText("Bench Press first");
 await expect(plan.getByRole("listitem").nth(1)).toContainText("Incline Dumbbell Press first");
 await expect(plan.getByRole("listitem").nth(2)).toContainText("Bench Press first");
 await expect(plan.getByRole("listitem").nth(3)).toContainText("Incline Dumbbell Press first");
 await expect(plan.getByText("Log RPE",{exact:true})).toHaveCount(4);
 await expect(page.getByRole("group",{name:"Historical e1RM timeline"})).toBeVisible();
 await expect(page.locator(".hero-card").getByText("Evidence scale L1–L5")).toBeVisible();
 await page.getByRole("button",{name:"Settings",exact:true}).click();
 await expect(page.getByRole("link",{name:"Connect with Hevy"})).toHaveAttribute("href","/connect");
});
