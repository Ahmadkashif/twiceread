import { readdirSync, readFileSync } from "node:fs";
import Database from "better-sqlite3";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import OutdatedPage from "@/app/app/outdated/page";
import EnglishPage from "@/app/app/sheets/[id]/page";
import PrintPage from "@/app/app/sheets/[id]/print/page";
import VersionPage from "@/app/app/versions/[id]/page";
import PatientPage from "@/app/s/[token]/page";
import { type Printed, signedOn } from "@/product/desk";
import { db } from "@/server/db";
import { dayOf } from "@/server/zone";
import { Browser, type Person, signUp } from "./helpers";

// A page reads its visitor from here. Nothing else of Next.js is replaced, except what needs its router.
const asks = vi.hoisted(() => ({ headers: new Headers() }));
vi.mock("next/headers", () => ({ headers: async () => asks.headers, cookies: async () => ({ get: () => undefined }) }));
vi.mock("next/navigation", async (real) => ({ ...(await real<object>()), useRouter: () => ({ refresh() {}, push() {} }) }));

type Any = (props: never) => Promise<unknown>;
const words = async (page: Any, params: object, searchParams: object = {}) => renderToStaticMarkup(createElement("div", null, (await page({ params: Promise.resolve(params), searchParams: Promise.resolve(searchParams) } as never)) as ReactElement)).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const visit = (p: Person | null) => { asks.headers = new Headers(p ? { cookie: [...p.cookies].map(([k, v]) => `${k}=${v}`).join("; ") } : { "x-forwarded-for": "203.0.113.9" }); };

/** One English sheet that is signed at this moment, with its link. The clock stays there until the test ends. */
async function approvedAt(now: string, zone: string | null) {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
  const p = await signUp("Clinic");
  if (zone) await p.ok("PUT", "/api/workspace/zone", { zone });
  await p.ok("PATCH", "/api/clinic", { phone: "555-0142" });
  await p.ok("POST", "/api/readers", { userId: p.userId, languages: [], clinician: true, credential: "Nurse" });
  const { id } = await p.ok("POST", "/api/sheets", { text: "Your medicine\nTake 2 tablets a day." }), en = (await p.ok("GET", `/api/sheets/${id}`)).languages[0].id as string;
  const { print } = await p.ok("GET", `/api/versions/${en}`);
  await p.ok("POST", `/api/versions/${en}/sign`, { role: "clinician", print });
  const { link } = await p.ok("POST", "/api/shares", { kind: "sheet", id, do: "make" }), edition = (db().prepare("select id from edition where sheet_id = ?").get(id) as { id: string }).id;
  return { p, id, en, edition, token: (link.url as string).split("/s/")[1]! };
}
afterEach(() => { vi.useRealTimers(); });
const shown = async (x: Awaited<ReturnType<typeof approvedAt>>) => {
  visit(null); const patient = await words(PatientPage as Any, { token: x.token }, { l: "en" });
  visit(x.p); const paper = await words(PrintPage as Any, { id: x.id }), record = await words(VersionPage as Any, { id: x.edition }), stamp = await words(EnglishPage as Any, { id: x.id });
  return [patient.match(/approved (\S+)\./)?.[1], paper.match(/approved (\S+) by/)?.[1], record.match(/approved (\S+)\./)?.[1], record.match(/as the clinician, (\S+)/)?.[1], stamp.match(/Signed (\w+ \d+, \d+)/)?.[1]];
};
const all = (day: string, long: string) => [day, day, day, day, long];

test("the patient's page, the paper and the signature show the clinic's own day", async () => {
  // On a US evening UTC is a day ahead.
  for (const zone of ["America/New_York", "America/Los_Angeles"]) expect(await shown(await approvedAt("2027-01-15T01:00:00Z", zone)), zone).toEqual(all("2027-01-14", "January 14, 2027"));
  // In the early morning in Tokyo it is a day behind.
  expect(await shown(await approvedAt("2027-01-14T20:00:00Z", "Asia/Tokyo"))).toEqual(all("2027-01-15", "January 15, 2027"));
  // A clinic that never told us its zone is on Eastern time.
  expect(await shown(await approvedAt("2027-01-15T01:00:00Z", null))).toEqual(all("2027-01-14", "January 14, 2027"));
});

test("whoever reads the link, and from wherever, sees the same day", async () => {
  const x = await approvedAt("2027-01-15T01:00:00Z", "America/Los_Angeles");
  for (const reader of ["Asia/Tokyo", "Europe/Berlin"]) { asks.headers = new Headers({ "x-forwarded-for": "203.0.113.9", "x-time-zone": reader }); expect(await words(PatientPage as Any, { token: x.token }, { l: "en" })).toContain("approved 2027-01-14."); }
});

test("a new time zone leaves an approved day alone", async () => {
  const x = await approvedAt("2027-01-15T01:00:00Z", "America/New_York"), before = await shown(x);
  expect(before).toEqual(all("2027-01-14", "January 14, 2027"));
  for (const zone of ["Asia/Tokyo", "Pacific/Honolulu", "UTC"]) { await x.p.ok("PUT", "/api/workspace/zone", { zone }); expect(await shown(x), zone).toEqual(before); }
  // The next approval is on the day of the new zone.
  await x.p.ok("PUT", "/api/workspace/zone", { zone: "Asia/Tokyo" });
  await x.p.ok("PATCH", `/api/sheets/${x.id}`, { text: "Your medicine\nTake 3 tablets a day." });
  await x.p.ok("POST", `/api/versions/${x.en}/sign`, { role: "clinician", print: (await x.p.ok("GET", `/api/versions/${x.en}`)).print });
  expect(db().prepare("select no, approved_on from edition where sheet_id = ? order by no").all(x.id)).toEqual([{ no: 1, approved_on: "2027-01-14" }, { no: 2, approved_on: "2027-01-15" }]);
});

test("the day of a pull stays too", async () => {
  const x = await approvedAt("2027-01-15T01:00:00Z", "America/New_York");
  await x.p.ok("POST", `/api/versions/${x.en}/pull`, { why: "The dose is wrong." });
  await x.p.ok("PUT", "/api/workspace/zone", { zone: "Asia/Tokyo" }); visit(x.p);
  const page = await words(OutdatedPage as Any, {});
  expect(page).toContain("was approved 2027-01-14."); expect(page).toContain("pulled it on 2027-01-14: The dose is wrong.");
});

test("an approval from before the day was saved keeps the day that its paper shows", () => {
  const old = new Database(":memory:"), files = readdirSync("migrations").filter((f) => f.endsWith(".sql")).sort(), run = (f: string) => old.exec(readFileSync(`migrations/${f}`, "utf8"));
  old.pragma("foreign_keys = off"); files.filter((f) => f < "0101").forEach(run);
  const at = "2027-01-15T01:00:00.000Z";
  old.prepare("insert into workspace (id, trial_ends_at, zone) values ('w', ?, 'America/New_York')").run(at);
  old.prepare("insert into signature (id, workspace_id, version_id, role, user_id, name, credential, print, created_at, withdrawn_at) values ('s', 'w', 'v', 'clinician', 'u', 'Mia', 'Nurse', 'p', ?, '2027-01-16T02:00:00.000Z'), ('t', 'w', 'v', 'translator', 'u', 'Mia', 'Nurse', 'p', ?, null)").run(at, at);
  old.prepare("insert into edition (id, workspace_id, sheet_id, version_id, lang, no, print, content, created_at) values ('e', 'w', 'x', 'v', 'en', 1, 'p', '{}', ?)").run(at);
  old.prepare("insert into phrase (id, workspace_id, lang, english, other, version_id, sheet_title, approved_by, created_at) values ('f', 'w', 'es', 'a', 'b', 'v', 'T', 'Mia', ?)").run(at);
  run(files.find((f) => f.startsWith("0101"))!);
  expect(old.prepare("select signed_on, withdrawn_on from signature order by id").all()).toEqual([{ signed_on: "2027-01-15", withdrawn_on: "2027-01-16" }, { signed_on: "2027-01-15", withdrawn_on: null }]);
  expect(old.prepare("select approved_on from edition union all select approved_on from phrase").all()).toEqual([{ approved_on: "2027-01-15" }, { approved_on: "2027-01-15" }]);
  expect(signedOn({ role: "clinician", name: "Mia", credential: "Nurse", at, both: false })).toBe("2027-01-15");
  old.close();
});

test("the sample's days fit its own clock", async () => {
  const b = new Browser(); await b.ok("POST", "/api/sample");
  const { id } = db().prepare("select id from workspace where sample = 1 order by rowid desc").get() as { id: string };
  const rows = ["signature", "edition", "phrase"].flatMap((t) => db().prepare(`select '${t}' what, created_at at, ${t === "signature" ? "signed_on" : "approved_on"} day from ${t} where workspace_id = ?`).all(id) as { what: string; at: string; day: string }[]);
  expect(new Set(rows.map((r) => r.what)).size).toBe(3);
  for (const r of rows) expect(r.day, r.what).toBe(dayOf({ id }, r.at));
  for (const { content } of db().prepare("select content from edition where workspace_id = ?").all(id) as { content: string }[]) for (const x of (JSON.parse(content) as Printed).signed) expect(x.on).toBe(dayOf({ id }, x.at));
});
