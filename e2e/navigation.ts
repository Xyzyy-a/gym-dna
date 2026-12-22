import type {Page} from "@playwright/test";

// These helpers exercise the actual visible disclosure controls rather than
// bypassing the simplified navigation.
export async function research(page:Page,name:string){
 const target=page.getByRole("button",{name,exact:true});
 if(!(await target.isVisible()))await page.locator(".research-toggle").click();
 await target.click();
}
export async function example(page:Page,name:string){
 const target=page.getByRole("button",{name,exact:true});
 if(!(await target.isVisible()))await page.locator(".overview-disclosure > summary").filter({hasText:/Meet Alex|Historia Alexa/}).click();
 await target.click();
}
export async function details(page:Page){
 const section=page.locator(".overview-disclosure").filter({has:page.getByText(/Detailed history, statistics & readiness|Szczegółowa historia, statystyki i gotowość do analizy/,{exact:true})});
 if(await section.getAttribute("open")===null)await section.locator("summary").first().click();
}
