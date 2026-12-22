import {test,expect} from "@playwright/test";
test("capture application screenshots",async({page})=>{
 test.skip(!process.env.CAPTURE_SCREENSHOTS,"Optional screenshot capture");
 await page.setViewportSize({width:1440,height:1040});
 await page.goto("/");
 await expect(page.getByRole("heading",{name:"Your training fingerprint"})).toBeVisible();
 await page.waitForTimeout(500);
 await page.screenshot({path:"docs/screenshots/01-dashboard.png",fullPage:true,animations:"disabled"});
 await page.getByRole("button",{name:"Explore evidence"}).click();
 await expect(page.getByRole("heading",{name:"Evidence log"})).toBeVisible();
 await page.waitForTimeout(350);
 await page.screenshot({path:"docs/screenshots/02-evidence.png",fullPage:true,animations:"disabled"});
 await page.getByRole("button",{name:"Experiment Lab",exact:true}).click();
 await page.screenshot({path:"docs/screenshots/03-experiment.png",fullPage:true,animations:"disabled"});
 await page.setViewportSize({width:390,height:844});
 await page.getByRole("button",{name:"Open navigation"}).click();
 await page.getByRole("button",{name:"Overview",exact:true}).click();
 await page.waitForTimeout(350);
 await page.screenshot({path:"docs/screenshots/04-mobile.png",fullPage:true,animations:"disabled"});
});

test("capture current synthetic contest materials",async({page})=>{
 test.skip(!process.env.CAPTURE_SCREENSHOTS,"Optional screenshot capture");
 await page.setViewportSize({width:1440,height:1080});
 await page.goto("/demo");
 await expect(page.getByRole("button",{name:"Start 4-session test"})).toBeVisible();
 await page.screenshot({path:"docs/judge-screenshots/01-discover.jpg",type:"jpeg",quality:78,animations:"disabled"});
 await page.getByRole("button",{name:"Explore evidence"}).click();
 await expect(page.getByRole("heading",{name:"Evidence log"})).toBeVisible();
 await page.screenshot({path:"docs/judge-screenshots/02-evidence.jpg",type:"jpeg",quality:78,animations:"disabled"});
 await page.getByRole("button",{name:"Start 4-session pilot"}).click();
 await page.getByRole("button",{name:"Save experiment"}).click();
 await page.getByRole("button",{name:"Simulate all four"}).click();
 const result=page.getByText("Four-session pilot completed");
 await expect(result).toBeVisible();
 await result.scrollIntoViewIfNeeded();
 await page.screenshot({path:"docs/judge-screenshots/03-test-result.jpg",type:"jpeg",quality:78,animations:"disabled"});
});
