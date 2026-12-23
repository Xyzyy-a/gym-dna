import {test,expect} from "@playwright/test";

for(const width of [320,1280])test("isolated quick tour at "+width,async({page})=>{
 await page.setViewportSize({width,height:800});
 await page.goto("/demo");
 const trigger=page.getByRole("button",{name:"Try the 45-second demo"});
 await trigger.click();
 const d=page.getByRole("dialog");
 await expect(d).toContainText("-4.8%");
 await d.getByText("See four sessions").click();
 await expect(d.getByRole("listitem")).toHaveCount(4);
 await d.getByText("Run simulation").click();
 for(const delta of ["-4.0%","-6.0%","-5.0%"])await expect(d).toContainText(delta);
 await expect(d.getByRole("link")).toHaveAttribute("href","/connect");
 expect(await d.evaluate(x=>x.scrollWidth<=x.clientWidth)).toBeTruthy();
 await page.keyboard.press("Escape");
 await expect(trigger).toBeFocused();
 await page.getByRole("combobox",{name:"Language",exact:true}).selectOption("pl");
 await page.getByText("Zobacz demo w 45 sekund").click();
 await expect(d).toContainText("Czy kolejność ma znaczenie?");
 await d.getByText("Zamknij").click();
});
test("new pilot precedes existing example and updates coach",async({page})=>{
 await page.goto("/demo");
 await page.getByRole("button",{name:"Start 4-session test",exact:true}).click();
 await page.getByRole("button",{name:"Save experiment"}).click();
 const buttons=page.getByRole("button",{name:/^Simulate all/});
 await expect(buttons.first()).toHaveText("Simulate all four");
 await buttons.first().click();
 await expect(page.getByText("Four-session pilot completed",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"DNA Coach",exact:true}).click();
 await expect(page.getByText(/Preliminary B vs A: -5.0%/)).toBeVisible();
});