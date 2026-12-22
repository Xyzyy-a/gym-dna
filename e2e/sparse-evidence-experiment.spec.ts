import {research} from "./navigation";
import {test,expect} from "@playwright/test";
import {demoData,demoExperiment} from "../lib/demo";
import {analyze} from "../lib/analytics";
test("one matched pair shows both dated records, not an aggregate or a lonely plot",async({page})=>{
 const push=demoData.workouts.filter(w=>w.exercises.some(e=>e.id==="bench"));
 let chosen:{data:typeof demoData;title:string}|undefined;
 for(let size=4;size<=12&&!chosen;size++)for(let i=0;i+size<=push.length&&!chosen;i++){const data={...demoData,synthetic:false,workouts:push.slice(i,i+size)};const f=analyze(data).findings.find(x=>x.kind==="order"&&x.pairs.length===1);if(f)chosen={data,title:f.title};}
 expect(chosen).toBeTruthy(); const fixture=chosen!;
 await page.context().addCookies([{name:"dna_session",value:"mock-route-only",url:"http://127.0.0.1:3000"}]);
 await page.route("**/api/status",r=>r.fulfill({json:{configured:true,connected:true,username:"Test identity"}}));
 await page.route("**/api/data",r=>r.fulfill({json:{data:fixture.data,experiments:[],plans:[]}}));
 await page.goto("/");await expect(page.getByText("HEVY CONNECTED",{exact:true})).toBeVisible();
 await research(page,"Evidence Explorer");
 await page.locator(".evidence-list").getByText(fixture.title,{exact:true}).first().click();
 await expect(page.locator(".pair-record")).toHaveCount(2);await expect(page.getByText("Difference in this one pair only:",{exact:false})).toBeVisible();
});
test("new live experiment separates historical and future sessions, mobile sync works",async({page})=>{
 await page.setViewportSize({width:320,height:844});const exp={...demoExperiment,id:"live-example",name:"Live order test",createdAt:"2026-12-21T12:00:00Z"};
 await page.context().addCookies([{name:"dna_session",value:"mock-route-only",url:"http://127.0.0.1:3000"}]);
 await page.route("**/api/status",r=>r.fulfill({json:{configured:true,connected:true,username:"Test identity"}}));let sync=0;await page.route("**/api/data",r=>{sync++;return r.fulfill({json:{data:{...demoData,synthetic:false},experiments:[exp],plans:[]}})});
 await page.goto("/");await expect(page.getByText("HEVY CONNECTED",{exact:true})).toBeVisible();await page.getByRole("button",{name:"Open navigation"}).click();await page.getByRole("button",{name:"Experiment Lab",exact:true}).click();
 await expect(page.getByText("0/8 sessions",{exact:true})).toBeVisible();await expect(page.getByRole("heading",{name:"Historical starting point"})).toBeVisible();await expect(page.getByRole("button",{name:"Copy next variant"})).toBeVisible();await expect(page.getByRole("link",{name:"Open Hevy"})).toBeVisible();await expect(page.getByText("Waiting for your first workout logged after the experiment was created.",{exact:false})).toBeVisible();await page.getByRole("button",{name:"Sync and check sessions"}).click();await expect.poll(()=>sync).toBeGreaterThan(1);await expect(page.getByText("0/8 sessions",{exact:true})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
