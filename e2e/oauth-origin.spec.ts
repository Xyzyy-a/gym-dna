import {test,expect} from "@playwright/test";
test("consent page native same-origin form retains Origin without leaking referrers cross-origin",async({page})=>{
 const res=await page.goto("/connect");
 expect(res?.headers()["referrer-policy"]).toBe("same-origin");
 const expectedOrigin=new URL(page.url()).origin;
 // Stub the POST before it reaches any server or OAuth provider. The browser
 // still computes real navigation request headers for the native form.
 let observedOrigin:string|undefined;
 await page.route("**/api/oauth/start",async route=>{
  observedOrigin=(await route.request().allHeaders()).origin;
  await route.fulfill({status:200,contentType:"text/plain",body:"intercepted consent test"});
 });
 await page.evaluate(()=>{
  const form=document.createElement("form");
  form.method="POST";form.action="/api/oauth/start";
  document.body.append(form);
  form.requestSubmit();
 });
 await expect(page.getByText("intercepted consent test")).toBeVisible();
 expect(observedOrigin).toBe(expectedOrigin);
 const privacy=await page.goto("/privacy");
 expect(privacy?.headers()["referrer-policy"]).toBe("no-referrer");
});
