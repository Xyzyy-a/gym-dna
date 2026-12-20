import {test,expect} from "@playwright/test";
test("PL/EN switch keeps draft edits and remembers the selection",async({page})=>{
 await page.goto("/");
 await expect(page.getByRole("heading",{name:"Your training fingerprint"})).toBeVisible();
 await page.getByRole("combobox",{name:"Language",exact:true}).selectOption("pl");
 await expect(page.locator("html")).toHaveAttribute("lang","pl");
 await expect(page.getByRole("heading",{name:"Twój profil treningowy"})).toBeVisible();
 await page.getByRole("button",{name:"Kreator planów",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Kreator planów",exact:true})).toBeVisible();
 await page.getByRole("textbox",{name:"Nazwa planu",exact:true}).fill("Mój plan testowy");
 await page.getByRole("combobox",{name:"Język",exact:true}).selectOption("en");
 await expect(page.getByRole("heading",{name:"Plan Lab",exact:true})).toBeVisible();
 await expect(page.getByRole("textbox",{name:"Plan name",exact:true})).toHaveValue("Mój plan testowy");
 await page.getByRole("combobox",{name:"Language",exact:true}).selectOption("pl");
 await page.reload();
 await expect(page.locator("html")).toHaveAttribute("lang","pl");
 await expect(page.getByRole("heading",{name:"Twój profil treningowy"})).toBeVisible();
});
test("Polish evidence and progress recommendations have real translated contents",async({page})=>{
 await page.goto("/");
 await page.getByRole("combobox",{name:"Language",exact:true}).selectOption("pl");
 await page.getByRole("button",{name:"Eksplorator dowodów",exact:true}).click();
 await expect(page.getByText("Mediana różnicy",{exact:true})).toBeVisible();
 await expect(page.getByText("Powtarzalny kierunek",{exact:true}).first()).toBeVisible();
 await page.getByRole("button",{name:"Pulpit",exact:true}).click();
 await page.getByRole("button",{name:"Demo Coacha",exact:true}).click();
 await expect(page.getByText("Możliwa stagnacja",{exact:true}).first()).toBeVisible();
 await page.getByRole("button",{name:"Czy mój progres stanął?",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Progres",exact:true})).toBeVisible();
 await expect(page.getByText("Bench Press · Możliwa stagnacja",{exact:true}).first()).toBeVisible();
 if(process.env.CAPTURE_SCREENSHOTS)await page.screenshot({path:"docs/screenshots/13-polish-coach.png",fullPage:true});
});
test("Polish mobile dashboard and planner have no horizontal overflow",async({page})=>{
 const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
 for(const width of [320,390,768]){
  await page.setViewportSize({width,height:844});await page.goto("/");
  await page.locator(".language-switch select").selectOption("pl");
  await expect(page.getByRole("heading",{name:"Twój profil treningowy"})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.getByRole("button",{name:"Utwórz plan",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Kreator planów",exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  if(width===390&&process.env.CAPTURE_SCREENSHOTS)await page.screenshot({path:"docs/screenshots/14-polish-plan-mobile.png",fullPage:true});
 }
 expect(errors).toEqual([]);
});
test("privacy notice shares language and retains English fallback",async({page})=>{
 await page.goto("/privacy");await page.getByRole("combobox",{name:"Language",exact:true}).selectOption("pl");
 await expect(page.getByRole("heading",{name:"Informacja o prywatności",exact:true})).toBeVisible();
 await page.getByRole("combobox",{name:"Język",exact:true}).selectOption("en");
 await expect(page.getByRole("heading",{name:"Privacy notice",exact:true})).toBeVisible();
});
