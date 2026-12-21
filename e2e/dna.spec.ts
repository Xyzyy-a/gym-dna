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
