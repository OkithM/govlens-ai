// Exercise the actual browser, including local recognition and PDF generation, with fictional data.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
import { PDFDocument } from "pdf-lib";
const executablePath = [
  process.env.BROWSER_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe",
].find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath, headless: true });
const context = await browser.newContext();
const page = await context.newPage();
const requests = [],
  external = [],
  errors = [];
context.on("request", (r) => {
  if (r.method() === "POST") requests.push(r.url());
  if (/^https?:/.test(r.url()) && !r.url().startsWith("http://127.0.0.1:3000/"))
    external.push(r.url());
});
page.on("pageerror", (e) => errors.push(e.message));
try {
  await page.goto("http://127.0.0.1:3000");
  const lang = page.getByRole("combobox");
  for (const [code, name] of [
    ["si", "හිස් පෝරමයකින් අරඹන්න"],
    ["ta", "வெற்றுப் படிவத்துடன் தொடங்குங்கள்"],
    ["en", "Start with a blank form"],
  ]) {
    await lang.selectOption(code);
    await page.getByRole("heading", { name }).waitFor();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("button", { name: "Try a practice form" }).click();
  await page.locator(".privateBox>summary").click();
  const pdf = await PDFDocument.create();
  pdf
    .addPage()
    .drawText("Full name: Example Citizen", { x: 50, y: 740, size: 24 });
  const privateInput = page.locator(".fileLabel input");
  await privateInput.setInputFiles({
    name: "fictional.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await pdf.save()),
  });
  await page
    .locator(".match input:not([type=checkbox])")
    .first()
    .waitFor({ timeout: 90000 });
  assert.equal(
    await page
      .locator(".match input:not([type=checkbox])")
      .first()
      .inputValue(),
    "Example Citizen",
  );
  await page.getByRole("button", { name: "Apply selected values" }).click();
  assert.equal(
    await page.locator(".panel label input").inputValue(),
    "Example Citizen",
  );
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1100;
    c.height = 220;
    const x = c.getContext("2d");
    x.fillStyle = "white";
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "black";
    x.font = "44px Arial";
    x.fillText("Full name: Sample Applicant", 55, 115);
    return c.toDataURL().split(",")[1];
  });
  await privateInput.setInputFiles({
    name: "fictional.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await page
    .locator(".match input:not([type=checkbox])")
    .first()
    .waitFor({ timeout: 120000 });
  assert.match(await page.locator("pre").textContent(), /Sample Applicant/i);
  await page.getByRole("button", { name: "Review & download" }).click();
  await page.getByRole("button", { name: "Download answer sheet" }).click();
  await page.getByRole("dialog").waitFor();
  const url = await page
    .getByRole("link", { name: "Download PDF" })
    .getAttribute("href");
  const bytes = await page.evaluate(
    async (url) =>
      Array.from(new Uint8Array(await (await fetch(url)).arrayBuffer())),
    url,
  );
  assert.equal(
    (await PDFDocument.load(Uint8Array.from(bytes))).getPageCount(),
    1,
  );
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Write a letter" }).click();
  await page.getByLabel("Recipient or office").fill("Sample office");
  await page
    .getByLabel("What are you requesting?")
    .fill("Please review the attached practice form.");
  await page.getByLabel("Your name").fill("Example Citizen");
  await page.getByRole("button", { name: "Prepare editable letter" }).click();
  assert.match(await page.locator("textarea").inputValue(), /Please review/);
  await page.getByRole("button", { name: "Checklist & next steps" }).click();
  await page.locator(".item input").check();
  await page.getByRole("button", { name: "End session" }).click();
  await page
    .getByRole("heading", { name: "Start with a blank form" })
    .waitFor();
  assert.equal(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
    0,
  );
  assert.deepEqual(requests, []);
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
  // Confirm the original-PDF path separately using a deterministic analysis fixture.
  const template = await PDFDocument.create(),
    firstPage = template.addPage();
  const textField = template.getForm().createTextField("full_name");
  textField.addToPage(firstPage, { x: 70, y: 680, width: 300, height: 28 });
  const l = (s) => ({ en: s, si: s, ta: s });
  const fixture = {
    readable: true,
    title: l("Example membership"),
    summary: l("Test fixture"),
    fields: [
      {
        label: l("Name"),
        original: "Name",
        question: l("What is your name?"),
        hint: l(""),
        identity: "fullName",
        kind: "text",
        required: true,
        page: 1,
        pdfName: "full_name",
        options: [],
      },
    ],
    attachments: [],
    steps: [],
    uncertainties: [],
  };
  await page.route("**/api/assistant", (r) => {
    const body = r.request().postDataJSON();
    assert.equal(body.action, "analyze");
    assert.deepEqual(body.pdfNames, ["full_name"]);
    assert.equal(body.consent, true);
    return r.fulfill({ json: { guide: fixture } });
  });
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "blank.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(await template.save()),
    });
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Read my form" }).click();
  await page.getByRole("heading", { name: "What is your name?" }).waitFor();
  await page.getByRole("textbox").fill("Sample Tester");
  await page.getByRole("button", { name: "Review & download" }).last().click();
  await page.getByRole("button", { name: "Preview filled form" }).click();
  await page.getByRole("dialog").waitFor();
  const filledUrl = await page
    .getByRole("link", { name: "Download PDF" })
    .getAttribute("href");
  const filledBytes = await page.evaluate(
    async (u) =>
      Array.from(new Uint8Array(await (await fetch(u)).arrayBuffer())),
    filledUrl,
  );
  assert.equal(
    (await PDFDocument.load(Uint8Array.from(filledBytes)))
      .getForm()
      .getTextField("full_name")
      .getText(),
    "Sample Tester",
  );
  console.log(
    "PASS: arbitrary fillable PDF produced a downloadable original with its field populated (simulated Gemini extraction).",
  );
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "End session" }).click();
  await page.unroute("**/api/assistant");
  await page.route("**/api/assistant", r => r.fulfill({ status: 503, json: {error: "overload"} }));
  await page.locator('input[type=file]').setInputFiles({
    name: "blank.pdf", mimeType: "application/pdf", buffer: Buffer.from(await template.save()),
  });
  await page.getByRole("checkbox").check();
  await page.getByRole("button", {name: "Read my form"}).click();
  await page.getByRole("button", {name: "View original form"}).waitFor();
  assert.match(await page.getByRole("status").textContent(), /Gemini is busy/);
  await page.getByRole("textbox").fill("Local Example");
  await page.getByRole("button", {name: "Review & download"}).last().click();
  await page.getByRole("button", {name: "Preview filled form"}).click();
  const localUrl = await page.getByRole("link", {name: "Download PDF"}).getAttribute("href");
  const localBytes = await page.evaluate(async u => Array.from(new Uint8Array(await (await fetch(u)).arrayBuffer())), localUrl);
  assert.equal((await PDFDocument.load(Uint8Array.from(localBytes))).getForm().getTextField("full_name").getText(), "Local Example");
  console.log("PASS: provider overload opens actual PDF fields locally and preserves the entered value in the export.");
  console.log(
    "PASS: three languages, mobile layout, private PDF extraction, private image OCR, reviewed autofill, PDF, letter, checklist, cleared session, zero outbound/private POST requests.",
  );
} finally {
  await browser.close();
}
