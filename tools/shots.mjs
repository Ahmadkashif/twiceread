// Takes the pictures in docs/screenshots from a running server. usage: node tools/shots.mjs [address] [folder]   ALL=1 takes every page.
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
const at = process.argv[2] ?? "http://127.0.0.1:5212", out = process.argv[3] ?? "docs/screenshots", all = !!process.env.ALL, browser = await chromium.launch({ channel: process.env.PW_CHANNEL }); mkdirSync(out, { recursive: true });
for (const [size, viewport] of [["", { width: 1280, height: 800 }], ["-phone", { width: 360, height: 740 }]]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: size ? 2 : 1 }); page.on("pageerror", (e) => console.log("ERROR", page.url(), e.message)); page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", page.url(), m.text()); });
  const shot = async (name, path, fullPage = true) => { if (path) await page.goto(path.startsWith("http") ? path : at + path); if (fullPage) await page.addStyleTag({ content: ".next { position: static !important } .tongues { content-visibility: visible !important }" }); await page.waitForTimeout(350); await page.screenshot({ path: `${out}/${name}${size}.png`, fullPage }); const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (wide > 0) console.log("WIDE", name + size, wide); };
  await shot("home", "/", false);
  if (all) await shot("home-all", "/");
  if (!size || all) for (const n of ["how-it-works", "method", "pricing", ...(all ? ["help", "contact"] : [])]) await shot(n, `/${n}`);
  await page.goto(at); await page.getByRole("button", { name: "Open a sample clinic" }).click(); await page.waitForURL("**/app"); await shot("sheets");
  const { sheets } = await (await page.request.get(`${at}/api/sheets`)).json(), id = (t) => sheets.find((s) => s.title === t).id, stitches = id("Caring for your stitches");
  await shot("held", `/app/sheets/${stitches}/zh`);
  if (!size || all) { await shot("reuse", `/app/sheets/${id("Caring for a burn")}/es`); await shot("outdated", "/app/outdated"); await shot("sheet", `/app/sheets/${stitches}`); await shot("sentences", "/app/sentences"); }
  if (all) { await shot("en-sign", `/app/sheets/${id("Using your inhaler")}`); await shot("pt", `/app/sheets/${stitches}/pt`); await shot("ht", `/app/sheets/${id("Getting ready for your blood test")}/ht`); await shot("new", "/app/new"); await shot("edit", `/app/sheets/${id("Using your inhaler")}/edit`); await shot("people", "/app/people"); await shot("history", "/app/history"); await shot("print", `/app/sheets/${stitches}/print?l=es`); }
  const url = await (await page.request.post(`${at}/api/shares`, { headers: { origin: at }, data: { kind: "sheet", id: stitches, do: "make" } })).json();
  if (size || all) { await shot("patient", `${url.link.url}?l=es`); await shot("patient-pick", url.link.url); const p2 = await (await page.request.post(`${at}/api/shares`, { headers: { origin: at }, data: { kind: "sheet", id: id("Taking your antibiotic"), do: "make" } })).json(); await shot("checking", `${p2.link.url}?l=es`); }
  await page.close();
}
await browser.close();
