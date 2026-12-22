import {chromium} from "playwright";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
for(const width of [1440,390,320]){
 const page=await browser.newPage({offline:true,viewport:{width,height:width===1440?1040:844}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 const check=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
 const click=name=>page.getByRole("button",{name,exact:true}).first().click({timeout:5000});
 const screenshot=async(name)=>{if(width===1440&&process.env.CAPTURE_SCREENSHOTS)await page.screenshot({path:"docs/judge-screenshots/"+name+".png",animations:"disabled"})};
 await page.goto(pathToFileURL(process.cwd()+"/dist/GYM-DNA-demo.html").href);
 await page.locator(".hero-card").waitFor();await check();await screenshot("01-discover");
 await click("Explore evidence");await page.getByText("Evidence checks",{exact:true}).waitFor();await check();await screenshot("02-evidence");
 await click("Plan an experiment");await click("Save experiment");
 const card=page.locator(".panel").filter({has:page.getByText("0/8 sessions",{exact:true})});
 await card.getByRole("button",{name:"Simulate all eight"}).click();
 const complete=page.locator(".panel").filter({hasText:"Variant A had higher observed output"});await complete.waitFor();await check();
 if(width===1440&&process.env.CAPTURE_SCREENSHOTS)await complete.screenshot({path:"docs/judge-screenshots/03-test-result.png"});
 await page.reload();await page.locator(".overview-disclosure > summary").filter({hasText:"Meet Alex"}).click();await click("Fixed routine demo");await page.locator(".load-review").waitFor();await check();
 await page.locator(".language-switch select").selectOption("pl");await page.getByText("Przy tym samym ciężarze",{exact:true}).waitFor();await check();
 if(width===1440&&process.env.CAPTURE_SCREENSHOTS)await page.screenshot({path:"docs/screenshots/12-polish-overview.png"});
 await click("Porównaj dwie kolejności");await click("Zapisz eksperyment");await page.locator(".demo-rehearsal select").selectOption("unmatched");await click("Symuluj wszystkie osiem");await page.locator("summary").filter({hasText:"Dlaczego sesje"}).click();await check();assert.equal(await page.getByText("Różnica większa niż jedno powtórzenie",{exact:true}).count(),8);
 assert.deepEqual(errors,[]);await page.close();console.log(width,"offline passed");
}
}finally{await browser.close()}
