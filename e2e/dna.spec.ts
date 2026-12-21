import { test, expect } from "@playwright/test";
for (const width of [320, 390, 1440])
  test("DNA profile, matrix and scoped evidence " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.goto("/");
    if (width < 800)
      await page.getByRole("button", { name: "Open navigation" }).click();
    await page.getByRole("button", { name: "My DNA", exact: true }).click();
    await page.getByLabel("DNA Evolution").selectOption("90");
    await expect(page.locator(".dna-bars i")).toHaveCount(56);
    await page.getByLabel("Period", { exact: true }).selectOption("180");
    await expect(page.locator(".matrix button").first()).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.locator(".matrix button").first().click();
    await expect(page.getByText("Analysis window · 180d")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Evidence log" }),
    ).toBeVisible();
  });
test("sandbox rule follows decision and can be undone", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Experiment Lab").click();
  await button("Simulate all eight").click();
  await button("Apply to DNA").click();
  await button("DNA Coach").click();
  await expect(page.getByText(/Your A.B rules/)).toBeVisible();
  await button("Review pairs and decision").click();
  await button("Undo decision").click();
  await button("My DNA").click();
  await expect(page.getByText(/Your A.B rules/)).toHaveCount(0);
});
test("private PNG preview and protocol invitation", async ({ page }) => {
  await page.goto("/#order-lab");
  await page.getByRole("button", { name: "Choose exercises" }).click();
  await expect(
    page.getByRole("heading", { name: "Create order experiment" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "My DNA" }).click();
  await page.locator(".lab-share summary").click();
  await expect(page.locator(".lab-share input")).not.toBeChecked();
  for (const h of [1080, 1350, 1920]) {
    await page.getByLabel("Image ratio").selectOption(String(h));
    await expect(page.locator("canvas")).toHaveAttribute("height", String(h));
    const pending = page.waitForEvent("download");
    await page.getByRole("button", { name: "PNG ↓" }).click();
    const file = await pending;
    expect(await file.failure()).toBeNull();
  }
});
test("judge sandbox never requests account data even with an existing session", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/api/")) requests.push(r.url());
  });
  await page
    .context()
    .addCookies([
      { name: "dna_session", value: "test", url: "http://127.0.0.1:3000" },
    ]);
  await page.goto("/demo");
  await expect(page.getByText("SYNTHETIC DEMO", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Explore evidence" }).click();
  await page.getByRole("button", { name: "Plan an experiment" }).click();
  await page.getByRole("button", { name: "Save experiment" }).click();
  await page
    .getByRole("button", { name: "Simulate all eight" })
    .first()
    .click();
  await page.getByRole("button", { name: "Apply to DNA" }).first().click();
  await page.getByRole("button", { name: "DNA Coach", exact: true }).click();
  await expect(page.getByText(/Your A.B rules/)).toBeVisible();
  expect(requests).toEqual([]);
});
test("status label remains fully readable at phone widths",async({page})=>{
 await page.goto("/");
 for(const width of [320,390,620]){
  await page.setViewportSize({width,height:820});
  for(const lang of ["en","pl"]){
   await page.locator(".language-switch select").selectOption(lang);
   await page.evaluate(()=>document.body.style.fontFamily='"DejaVu Sans",system-ui');
   await expect(page.locator(".status-pill")).toBeVisible();
   expect(await page.locator(".status-pill").evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  }
 }
});
test("long Polish action wraps with wide system fonts",async({page})=>{
 await page.setViewportSize({width:320,height:844});
 await page.goto("/");
 await page.locator(".language-switch select").selectOption("pl");
 await page.evaluate(()=>document.body.style.fontFamily='"DejaVu Sans",system-ui');
 const action=page.locator(".decision-card button").first();
 await expect(action).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 expect(await action.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThanOrEqual(1);
 await page.locator(".mobile-menu").click();
 await page.locator(".sidebar .nav-button").nth(3).click();
 await expect(page.locator(".coach-rec-grid")).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
