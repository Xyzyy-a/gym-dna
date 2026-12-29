import {research,details} from "./navigation";
import {test,expect} from "@playwright/test";
test("four-session journey from evidence to coach and private sharing",async({page})=>{
 await page.goto("/demo");
 await expect(page.locator("footer .status-pill")).toHaveText("SYNTHETIC DEMO");
 await expect(page.locator(".topbar .status-pill")).toHaveCount(0);
 await page.getByRole("button",{name:"Explore evidence"}).click();
 await page.getByRole("button",{name:"Start 4-session pilot"}).click();
 await page.getByRole("button",{name:"Save experiment"}).click();
 await expect(page.getByText(/^Return after 4 sessions\. Sync Hevy/)).toBeVisible();
 await page.getByRole("button",{name:"Simulate all four"}).click();
 await expect(page.getByText(/^Return after 4 sessions\. Sync Hevy/)).toHaveCount(0);
 await expect(page.getByText("What the pairs show",{exact:true})).toBeVisible();
 await expect(page.getByText(/Two pairs are preliminary/)).toContainText("Incline Dumbbell Press → Bench Press");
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
 await research(page,"Interference Map");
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
 await expect(plan.getByText("Log weight, reps and RPE",{exact:true})).toHaveCount(4);
 await details(page);
 await expect(page.getByRole("group",{name:"Historical e1RM timeline"})).toBeVisible();
 await expect(page.locator(".hero-card").getByText("Evidence scale L1–L5")).toBeVisible();
 await page.getByRole("button",{name:"Settings",exact:true}).click();
 await expect(page.getByRole("link",{name:"Connect with Hevy"})).toHaveAttribute("href","/connect");
});

test("data source notice persists across the public sandbox and all personal data stays unrequested",async({page})=>{
 const requests:string[]=[];
 page.on("request",r=>{if(new URL(r.url()).pathname.startsWith("/api/"))requests.push(r.url())});
 await page.goto("/");
 const source=page.getByRole("region",{name:"Data source"});
 await expect(source).toContainText("fictional examples, not your workouts");
 await expect(source).toContainText("After authorization and a successful import");
 for(const menu of ["My DNA","Experiment Lab","DNA Coach","Community","Settings"]){
  await page.getByRole("button",{name:menu,exact:true}).click();
  await expect(source).toBeVisible();
  await expect(source.getByRole("link",{name:"Analyze my workouts"})).toHaveAttribute("href","/connect");
 }
 expect(requests).toEqual([]);
});

test("connected first import never flashes fictional results; a failed import can be retried",async({page})=>{
 await page.context().addCookies([{name:"dna_session",value:"mock-route-only",url:"http://127.0.0.1:3000"}]);
 await page.route("**/api/status",route=>route.fulfill({json:{configured:true,connected:true,username:"Test identity"}}));
 let release!:()=>void;
 const wait=new Promise<void>(r=>{release=r});
 let calls=0;
 await page.route("**/api/data",async route=>{
  calls++;
  if(calls===1){await wait;return route.fulfill({status:503,json:{error:"Import unavailable"}});}
  const {demoData}=await import("../lib/demo");
  return route.fulfill({json:{data:{...demoData,synthetic:false,workouts:[],templates:[]},experiments:[],plans:[]}});
 });
 await page.goto("/");
 await expect(page.getByRole("heading",{name:"Importing your workouts"})).toBeVisible();
 await expect(page.locator(".matrix")).toHaveCount(0);
 await expect(page.locator(".hero-card")).toHaveCount(0);
 release();
 await expect(page.getByRole("alert").filter({hasText:"Import unavailable"})).toContainText("Import unavailable");
 await expect(page.locator(".matrix")).toHaveCount(0);
 await page.getByRole("button",{name:"Retry import"}).click();
 await expect(page.getByText("HEVY CONNECTED",{exact:true})).toBeVisible();
 await expect(page.getByText(/no logged workouts to analyze yet/)).toBeVisible();
 await expect(page.getByRole("region",{name:"Data source"})).toHaveCount(0);
 expect(calls).toBe(2);
});

test("first-time experience shows one main decision and keeps specialist tools reachable",async({page})=>{
 await page.goto("/");
 await expect(page.getByRole("button",{name:"More tools",exact:true})).toHaveAttribute("aria-expanded","false");
 await expect(page.getByRole("button",{name:"Interference Map",exact:true})).toHaveCount(0);
 await expect(page.getByRole("button",{name:"Start 4-session test",exact:true})).toBeVisible();
 await expect(page.getByRole("region",{name:"Four-session plan"})).toBeVisible();
 await expect(page.locator(".matrix")).toContainText("-4.8%");
 await expect(page.getByRole("group",{name:"Historical e1RM timeline"})).not.toBeVisible();
 await details(page);
 await expect(page.getByRole("group",{name:"Historical e1RM timeline"})).toBeVisible();
 await research(page,"Interference Map");
 await expect(page.getByRole("heading",{name:"Interference map"})).toBeVisible();
 await expect(page.locator(".matrix")).toContainText("+1.2%");
});

test("failed account status stays separate from demo and is retryable",async({page})=>{
 await page.context().addCookies([{name:"dna_session",value:"mock-route-only",url:"http://127.0.0.1:3000"}]);
 let calls=0;
 await page.route("**/api/status",route=>++calls===1?route.fulfill({status:503,json:{error:"Unavailable"}}):route.fulfill({json:{configured:true,connected:true,username:"Test identity"}}));
 await page.route("**/api/data",route=>route.fulfill({json:{data:{synthetic:false,workouts:[],templates:[],warnings:[]},experiments:[],plans:[]}}));
 await page.goto("/");
 await expect(page.getByRole("button",{name:"Retry connection check"})).toBeVisible();
 await expect(page.locator(".matrix")).toHaveCount(0);
 await expect(page.getByRole("region",{name:"Data source"})).toHaveCount(0);
 await page.getByRole("button",{name:"Retry connection check"}).click();
 await expect(page.getByText("HEVY CONNECTED",{exact:true})).toBeVisible();
 await expect(page.getByText(/no logged workouts to analyze yet/)).toBeVisible();
 expect(calls).toBe(2);
});

test("example matrix offers an explicit personal-data entry",async({page})=>{
 await page.goto("/demo");
 const link=page.getByRole("link",{name:"Connect Hevy to see your own interaction matrix."});
 await expect(link).toHaveAttribute("href","/connect");
 await link.click();
 await expect(page).toHaveURL(/\/connect$/);
});
