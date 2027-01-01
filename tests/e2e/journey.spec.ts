import { expect, type Page, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, quietLink, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});

const fever = "Fever at home\n\nWhat to do\n- Take 1 tablet every 6 hours.\n- Do not take more than 4 tablets in 24 hours.\n\nCall us if the fever lasts 3 days.";
const spanish = ["Fiebre en casa", "Qué hacer", "Tome 1 tableta cada 6 horas.", "Tome más de 4 tabletas en 24 horas.", "Llámenos si la fiebre dura 3 días."];
async function newSheet(page: Page, text = fever) {
  await page.goto("/app/new"); await expect(page.getByLabel("Or type or paste it here")).toHaveAccessibleDescription("Anyone with the link can read this. Leave out names and anything about one patient."); await page.getByLabel("Or type or paste it here").fill(text); await page.getByRole("button", { name: "Save this sheet" }).click(); await page.waitForURL(/\/app\/sheets\/[^/]+$/); return page.url();
}
/** These controls reload the page, and the next step must not race with that. */
async function reloads(page: Page, act: () => Promise<void>) { const loaded = page.waitForEvent("load"); await act(); await loaded; }
const line = (page: Page, n: number, lang = "Spanish") => page.getByRole("textbox", { name: `Line ${n} in ${lang}`, exact: true });
async function write(page: Page, n: number, text: string) { const saved = page.waitForResponse((r) => r.request().method() === "PATCH" && r.url().includes("/api/versions/")); await line(page, n).fill(text); await line(page, n).blur(); expect((await saved).ok()).toBe(true); }
const ticked = (page: Page, n: number, says = "I read it") => page.getByRole("checkbox", { name: new RegExp(`^${says} ?, line ${n}$`) });
async function readAll(page: Page, count: number, says = "I read it") { for (let n = 1; n <= count; n++) { const box = ticked(page, n, says); await box.scrollIntoViewIfNeeded(); await box.click(); await expect(box).toBeChecked(); } }

test("a sheet goes from English to the patient, and a changed dose takes it away", async ({ page, browser }) => {
  test.setTimeout(360_000);
  await signUp(page, "Dana", "Harbor Clinic");
  // Who signs, and the number patients call.
  await page.goto("/app/people"); await page.getByText("Change", { exact: true }).click(); await page.getByLabel("What makes them qualified").fill("Physician and certified medical interpreter"); await page.getByRole("checkbox", { name: "Signs as a clinician" }).check(); await page.getByText("Signs as a translator for").click(); for (const l of ["Spanish", "Mixteco"]) await page.getByRole("checkbox", { name: l }).check();
  await page.getByRole("button", { name: "Save for Dana" }).click(); await expect(page.getByText("Saved.", { exact: true })).toBeVisible(); await page.getByLabel("Phone number for patients").fill("555-0119"); await reloads(page, () => page.getByRole("button", { name: "Save the number" }).click()); await expect(page.getByText("Signs as a clinician and a translator for Spanish")).toBeVisible(); await checkPage(page);

  const sheet = await newSheet(page); await checkPage(page); await page.getByRole("button", { name: "Sign the English" }).click(); await expect(page.getByText("Approved, version 1")).toBeVisible();
  await page.getByLabel("Language", { exact: true }).selectOption("es"); await page.getByRole("button", { name: "Add this language" }).click(); await page.waitForURL("**/es");
  for (const [i, t] of spanish.entries()) await write(page, i + 1, t);
  await expect(page.locator(".held")).toContainText("The English says"); await expect(page.getByText("Held: 1 line differs")).toBeVisible(); await expect(page.getByRole("button", { name: "Sign as the translator" })).toHaveCount(0); await checkPage(page);
  // The reason box opens and closes, then the line is put right.
  await page.getByRole("button", { name: "It's right, and I'll say why" }).click(); await expect(page.getByLabel(/^Why is line 4 right/)).toBeVisible(); await page.getByRole("button", { name: "Cancel" }).click();
  await write(page, 4, "No tome más de 4 tabletas en 24 horas."); await expect(page.locator(".held")).toHaveCount(0); await readAll(page, 5);
  await page.getByRole("button", { name: "Sign as the translator" }).click(); await expect(page.locator(".stamp").first()).toContainText("Dana");
  // One person may not sign twice until the owner allows it.
  await page.getByRole("button", { name: "Sign as the clinician" }).click(); await expect(page.locator(".next .error")).not.toBeEmpty(); await page.goto("/app/people"); await reloads(page, () => page.getByRole("checkbox", { name: /Let one person sign/ }).click()); await expect(page.getByRole("checkbox", { name: /Let one person sign/ })).toBeChecked();
  await page.goto(`${sheet}/es`); await page.getByRole("button", { name: "Sign as the clinician" }).click(); await expect(page.getByText("Patients can open this version now.")).toBeVisible(); await expect(page.getByText("The same person signed both.")).toBeVisible(); await checkPage(page);

  // The link, the code and the paper.
  await page.goto(sheet); await page.getByRole("button", { name: "Make the link and the code" }).click(); await expect(page.getByRole("img", { name: "Code that opens this sheet" })).toBeVisible(); await checkPage(page); const url = await page.locator(".links code").innerText();
  const phone = await browser.newContext({ viewport: { width: 360, height: 740 } }), patient = await phone.newPage(); await patient.goto(url); await quietLink(phone.request, url); await expect(patient.getByText("Elija su idioma")).toBeVisible(); await checkPage(patient); await patient.getByRole("link", { name: "Español" }).click();
  await expect(patient.getByText("No tome más de 4 tabletas en 24 horas.")).toBeVisible(); await expect(patient.getByText(/One person signed both/)).toBeVisible(); await checkPage(patient); await patient.getByRole("link", { name: "Mostrar el inglés" }).click(); await expect(patient.getByText("Do not take more than 4 tablets in 24 hours.")).toBeVisible();
  await page.goto(`${sheet}/print?l=es`); await expect(page.locator(".print-foot")).toContainText("version 1, approved"); await checkPage(page); await page.emulateMedia({ media: "print" }); await expect(page.getByRole("button", { name: "Print it" })).toBeHidden(); await expect(page.locator(".app-head")).toBeHidden(); await page.emulateMedia({ media: null });

  // The dose changes. The old Spanish is gone from the patient's phone at once.
  await page.goto(`${sheet}/edit`); await expect(page.getByText(/Patients can open this now in English, Spanish/)).toBeVisible(); await checkPage(page); await page.getByLabel("Or type or paste it here").fill(fever.replace("every 6 hours", "every 8 hours")); await page.getByRole("button", { name: "Save the English" }).click(); await page.waitForURL(sheet);
  await patient.goto(`${url}?l=es`); await expect(patient.getByRole("heading", { name: "Estamos revisando esta hoja." })).toBeVisible(); await expect(patient.locator(".checking")).toContainText("555-0119"); expect(await patient.content()).not.toContain("6 horas"); await checkPage(patient);
  await page.goto("/app/outdated"); await expect(page.getByText("Take 1 tablet every 6 hours.").first()).toBeVisible(); await expect(page.getByText("Take 1 tablet every 8 hours.").first()).toBeVisible(); await checkPage(page);
  await page.goto(`${sheet}/print?l=es`); await expect(page.getByRole("heading", { name: "Nothing to print" })).toBeVisible(); await page.goto(sheet); await page.getByRole("button", { name: "Sign the English" }).click(); await expect(page.getByText("Approved, version 2")).toBeVisible();
  await page.goto(`${sheet}/es`); await write(page, 3, "Tome 1 tableta cada 8 horas."); await expect(ticked(page, 2)).toBeChecked(); await ticked(page, 3).click(); await page.getByRole("button", { name: "Sign as the translator" }).click(); await page.getByRole("button", { name: "Sign as the clinician" }).click(); await expect(page.getByText("Patients can open this version now.")).toBeVisible();
  await patient.reload(); await expect(patient.getByText("Tome 1 tableta cada 8 horas.")).toBeVisible();

  // A second sheet reuses the clinic's own sentences, to the letter.
  const second = await newSheet(page, "After your shot\n\nDo not take more than 4 tablets in 24 hours.\nCall us if the fever lasts 5 days."); await page.getByRole("button", { name: "Sign the English" }).click(); await expect(page.getByText("Approved, version 1")).toBeVisible(); await page.getByLabel("Language", { exact: true }).selectOption("es"); await page.getByRole("button", { name: "Add this language" }).click(); await page.waitForURL("**/es");
  await page.getByRole("button", { name: "Use it", exact: true }).click(); await expect(line(page, 2)).toHaveValue("No tome más de 4 tabletas en 24 horas."); await expect(line(page, 3)).toHaveValue(""); await expect(page.getByText(/Close to one you approved/)).toBeVisible(); await checkPage(page);
  await page.getByRole("button", { name: "Copy it and change it" }).click(); await line(page, 3).blur(); await expect(page.locator(".held")).toContainText("5 days"); await write(page, 3, "Llámenos si la fiebre dura 5 días."); await expect(page.locator(".held")).toHaveCount(0);
  // The file for an outside translator goes out and comes back.
  const csv = page.waitForEvent("download"); await page.getByRole("link", { name: /Download the file for a translator/ }).click(); const file = readFileSync(await (await csv).path(), "utf8"); expect(file).toContain("After your shot"); await page.getByLabel("The file that came back").setInputFiles({ name: "back.csv", mimeType: "text/csv", buffer: Buffer.from(file.replace(/After your shot[^\r\n]*/, "After your shot,Después de su vacuna")) }); await page.getByRole("button", { name: "Read the file in" }).click(); await expect(line(page, 1)).toHaveValue("Después de su vacuna");

  // Search the sentences, pull the first sheet, look at its old version. Pulled sentences are not offered again.
  await page.goto("/app/sentences"); await page.getByLabel("Find").fill("fever lasts"); await page.getByRole("button", { name: "Search" }).click(); await expect(page.locator("tbody tr")).toHaveCount(1); await checkPage(page);
  await page.goto(`${sheet}/es`); await page.getByText("Something is wrong with it").click(); await page.getByLabel("What is wrong with it").fill("Wrong drug name"); await page.getByRole("button", { name: "Pull it from patients now" }).click(); await expect(page.getByText("Patients can open this version now.")).toHaveCount(0); await patient.reload(); await expect(patient.getByRole("heading", { name: "Estamos revisando esta hoja." })).toBeVisible();
  await page.goto("/app/outdated"); await expect(page.getByText(/Wrong drug name/)).toBeVisible(); await page.goto(`${sheet}/es`); await page.getByRole("link", { name: "version 1", exact: true }).click(); await expect(page.getByText("Tome 1 tableta cada 6 horas.")).toBeVisible(); await expect(page.getByText(/kept as a record/)).toBeVisible(); await checkPage(page);
  await page.goto("/app/sentences"); await expect(page.getByText("Nothing here yet.")).toBeVisible();
  // Out of use, and back.
  await page.goto(sheet); await page.getByRole("button", { name: "Take it out of use" }).click(); await page.getByRole("button", { name: "Yes, take it out of use" }).click(); await expect(page.getByText("This sheet is out of use.")).toBeVisible(); await checkPage(page); await patient.goto(`${url}?l=en`); await expect(patient.getByText("Take 1 tablet every 8 hours.")).toHaveCount(0); await expect(patient.getByText("555-0119").first()).toBeVisible(); await page.getByRole("button", { name: "Bring it back" }).click(); await expect(page.getByText("This sheet is out of use.")).toHaveCount(0);
  await page.goto(second); await page.getByRole("link", { name: "Change the English" }).click(); await expect(page.getByLabel("Or type or paste it here")).toHaveValue(/After your shot/); await phone.close();
});

test("a language with only a recording", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await signUp(page, "Mia", "Valley Clinic"); await page.goto("/app/people"); await page.getByText("Change", { exact: true }).click(); await page.getByLabel("What makes them qualified").fill("Nurse, grew up with Mixteco"); await page.getByRole("checkbox", { name: "Signs as a clinician" }).check(); await page.getByText("Signs as a translator for").click(); await page.getByRole("checkbox", { name: "Mixteco" }).check(); await page.getByRole("button", { name: "Save for Mia" }).click(); await expect(page.getByText("Saved.", { exact: true })).toBeVisible(); await reloads(page, () => page.getByRole("checkbox", { name: /Let one person sign/ }).click()); await expect(page.getByRole("checkbox", { name: /Let one person sign/ })).toBeChecked(); await page.getByLabel("Phone number for patients").fill("555-0120"); await reloads(page, () => page.getByRole("button", { name: "Save the number" }).click()); await expect(page.getByText("Signs as a clinician and a translator for Mixteco")).toBeVisible();
  const sheet = await newSheet(page, "Fever\n\nCall us if you have a fever."); await page.getByRole("button", { name: "Sign the English" }).click(); await expect(page.getByText("Approved, version 1")).toBeVisible(); await page.getByLabel("Language", { exact: true }).selectOption("mix"); await page.getByRole("button", { name: "Add this language" }).click(); await page.waitForURL("**/mix"); await expect(page.getByText(/no check for Mixteco/)).toBeVisible();
  await page.getByRole("checkbox", { name: /There is only a recording/ }).click(); await expect(page.getByLabel("Or choose a sound file")).toBeVisible(); await page.getByLabel("Or choose a sound file").setInputFiles("public/sample-voice-es.mp3"); await page.getByLabel("Who is speaking").fill("Read by Mia"); await page.getByRole("button", { name: "Save this recording" }).click(); await expect(page.locator("main")).toContainText("Read by Mia"); await checkPage(page);
  await readAll(page, 2, "I heard it"); await page.getByRole("button", { name: "Sign as the translator" }).click(); await page.getByRole("button", { name: "Sign as the clinician" }).click(); await expect(page.getByText("Patients can open this version now.")).toBeVisible();
  await page.goto(sheet); await page.getByRole("button", { name: "Make the link and the code" }).click(); const url = await page.locator(".links code").innerText(), other = await browser.newContext({ viewport: { width: 360, height: 740 } }), patient = await other.newPage(); await patient.goto(`${url}?l=mix`); await expect(patient.getByText("This sheet is spoken.")).toBeVisible(); await expect.poll(() => patient.locator("audio").evaluate((a: HTMLAudioElement) => { if (!a.readyState) a.load(); a.preload = "metadata"; return a.duration > 10; })).toBe(true); await checkPage(patient); await other.close();
});

test("the sample opens without an account and fills every screen", async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto("/"); await page.getByRole("button", { name: "Open a sample clinic" }).click(); await page.waitForURL("**/app"); await expect(page.getByText("This is sample data")).toBeVisible(); await expect(page.locator(".todo li")).toHaveCount(6); await checkPage(page);
  const links = await page.locator(".sheets .langs a").evaluateAll((l) => l.map((a) => (a as HTMLAnchorElement).href)); expect(links.length).toBe(12); for (const l of links) { await page.goto(l); await checkPage(page); }
  for (const path of ["new", "outdated", "sentences", "people", "history", "settings"]) { await page.goto(`/app/${path}`); await checkPage(page); }
  await page.goto("/app"); await page.getByRole("link", { name: /^Read the Portuguese/ }).click(); await page.waitForURL("**/pt"); await page.getByRole("button", { name: "Sign as the clinician" }).click(); await expect(page.getByText("Patients can open this version now.")).toBeVisible();
});

test("the sheets on the home page compare what the visitor types", async ({ page }) => {
  await page.goto("/"); const says = page.locator(".print-both"), box = page.locator("#try");
  await expect(says).toContainText("Held"); await checkPage(page);
  for (const l of ["Spanish", "Portuguese", "Chinese"]) { await page.getByRole("button", { name: l, exact: true }).click(); await expect(says).toContainText("Held"); await page.getByRole("button", { name: "Change 4 to 6" }).click(); await expect(says).toContainText("6"); await page.getByRole("button", { name: "Put it right" }).click(); await expect(says).toContainText("Nothing differs"); await expect(says).toContainText("doesn't make it right"); }
  await page.getByRole("button", { name: "Sign as the translator" }).click(); await page.getByRole("button", { name: "Sign as the clinician" }).click(); await expect(says).toContainText("Signed twice"); await checkPage(page); await box.press("End"); await box.pressSequentially("!"); await expect(says).not.toContainText("Signed twice");
  for (const t of ["", "x", "a ".repeat(100), "<b>&amp;</b>", "💊💊"]) { await box.fill(t); await expect(says).toBeVisible(); expect(await says.innerText()).not.toMatch(/NaN|undefined/); } await checkPage(page);
});

test("sign up, work, invite, reset, export and delete", async ({ page, browser }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

  const email = await signUp(page);
  await expect(page.getByText("No sheets yet.")).toBeVisible();
  await checkPage(page);
  await newSheet(page);

  // Invite a colleague, who joins from the link in the message.
  const guest = newEmail("guest");
  await openMenu(page);
  await page.getByRole("link", { name: "Workspace" }).click();
  const zone = page.getByRole("combobox", { name: "Time zone" }); await expect(zone).toHaveValue(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)); await checkPage(page);
  await zone.selectOption("America/Los_Angeles"); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.", { exact: true })).toBeVisible(); await page.reload(); await expect(zone).toHaveValue("America/Los_Angeles");
  await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext();
  const theirs = await other.newPage();
  await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Corner Shop" })).toBeVisible();
  await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest");
  await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click();
  await expect(theirs.getByRole("link", { name: "Fever at home" }).first()).toBeVisible();
  await theirs.goto("/app/settings");
  await expect(theirs.getByText("Pacific. An owner can change it.")).toBeVisible(); await expect(theirs.getByRole("combobox", { name: "Time zone" })).toHaveCount(0);
  await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0);
  await other.close();

  // Forget the password, reset it from the message, and find the work still there.
  await openMenu(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await page.goto("/forgot");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email)));
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password");
  await expect(page.getByRole("link", { name: "Fever at home" }).first()).toBeVisible();

  await page.goto("/app/history");
  await expect(page.getByText("added a sheet: Fever at home")).toBeVisible();
  await page.goto("/app/settings");
  const zip = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download everything" }).click();
  expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete workspace" }).click();
  await page.getByRole("button", { name: "Yes, delete workspace" }).click();
  await page.waitForURL("**/welcome");
  expect(errors).toEqual([]);
});

test("on a phone the links are behind one Menu button", async ({ page }, info) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu", exact: true }), link = page.getByRole("banner").getByRole("link", { name: "Pricing" });
  if (info.project.name !== "phone") { await expect(button).toBeHidden(); await expect(link).toBeVisible(); return; }
  await expect(link).toBeHidden();
  expect((await page.locator("header").boundingBox())!.height).toBeLessThan(80);
  await button.click(); await checkPage(page);
  await page.keyboard.press("Escape"); await expect(link).toBeHidden(); await expect(button).toBeFocused();
  await button.click(); await link.click();
  await page.waitForURL("**/pricing"); await page.goto("/contact");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Message").fill("Hello there");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Your message is saved")).toBeVisible();
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  test.setTimeout(180_000); // about twenty pages, each checked by axe
  for (const path of ["/", "/how-it-works", "/method", "/pricing", "/help", "/privacy", "/terms", "/contact", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) { await page.goto(path); await checkPage(page); }
  // Empty pages too: a new clinic has nothing in it yet.
  await signUp(page); for (const path of ["", "/new", "/outdated", "/sentences", "/people", "/history", "/settings", "/account"]) { await page.goto(`/app${path}`); await checkPage(page); }
});
