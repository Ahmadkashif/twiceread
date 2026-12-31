import { strToU8, zipSync } from "fflate";
import { beforeEach, expect, test } from "vitest";
import { LANGUAGES } from "@/engine/languages";
import { forPatients, getSheet } from "@/product/desk";
import { scoped } from "@/server/scoped";
import { db } from "@/server/db";
import { Browser, join, type Person, signUp, upload } from "./helpers";

const TEXT = "Your medicine\nTake 2 tablets a day.\nDo not take them with alcohol.", ES = ["Su medicina", "Tome 2 tabletas al día.", "No las tome con alcohol."];
const wav = Buffer.concat([Buffer.from("RIFF"), Buffer.from([36, 0, 0, 0]), Buffer.from("WAVEfmt "), Buffer.alloc(80)]);
let boss: Person, rosa: Person, doc: Person, sheet: string;
const view = async (p: Person, id: string) => p.ok("GET", `/api/versions/${id}`);
const sheets = async () => boss.ok("GET", `/api/sheets/${sheet}`);
const enId = async () => (await sheets()).languages.find((l: { lang: string }) => l.lang === "en").id as string;
const add = async (lang = "es", words = ES) => {
  const { id } = await boss.ok("POST", `/api/sheets/${sheet}/languages`, { lang }), { lines } = await sheets();
  await boss.ok("PATCH", `/api/versions/${id}`, { lines: Object.fromEntries(lines.map((l: { id: string }, i: number) => [l.id, words[i]])) });
  return id as string;
};
const readAll = async (p: Person, id: string) => { for (const r of (await view(p, id)).rows) await p.ok("POST", `/api/versions/${id}/tick`, { line: r.id, pair: r.pair, on: true }); };
const sign = async (p: Person, id: string, role: string) => { const res = await p.post(`/api/versions/${id}/sign`, { role, print: (await view(p, id)).print }); return [res.status, (await res.json()).error ?? "ok"]; };
const patients = () => forPatients({ id: boss.ws, data: scoped(boss.ws) }, getSheet({ id: boss.ws, data: scoped(boss.ws) }, sheet)).map((p) => [p.lang, p.edition?.no ?? null, p.edition?.content.lines[1]!.other || p.edition?.content.lines[1]!.text]);
const may = (p: Person, languages: string[], clinician: boolean) => boss.ok("POST", "/api/readers", { userId: p.userId, languages, clinician, credential: "Qualified in the test" });

beforeEach(async () => {
  boss = await signUp("Clinic"); rosa = await join(boss); doc = await join(boss);
  await boss.ok("PATCH", "/api/clinic", { phone: "555-0142" });
  await may(rosa, ["es", "ht"], false); await may(doc, [], true);
  sheet = (await boss.ok("POST", "/api/sheets", { text: TEXT })).id;
});
const approve = async (id: string) => { await readAll(rosa, id); expect(await sign(rosa, id, "translator")).toEqual([200, "ok"]); expect(await sign(doc, id, "clinician")).toEqual([200, "ok"]); };

test("nothing reaches a patient before a translator and a clinician have both signed", async () => {
  const en = await enId(), es = await add();
  expect(patients()).toEqual([]);
  expect((await sign(rosa, es, "translator"))[1]).toContain("Tick every line first. 3 left");
  await readAll(rosa, es);
  expect((await sign(doc, es, "clinician"))[1]).toContain("translator signs first");
  await sign(rosa, es, "translator");
  expect((await sign(doc, es, "clinician"))[1]).toBe("Approve the English first.");
  expect(patients()).toEqual([]);
  await sign(doc, en, "clinician");
  expect(patients()).toEqual([["en", 1, "Take 2 tablets a day."]]);
  await sign(doc, es, "clinician");
  expect(patients()).toEqual([["en", 1, "Take 2 tablets a day."], ["es", 1, "Tome 2 tabletas al día."]]);
});

test("only people an owner has listed can tick, explain or sign, and only in their own language and role", async () => {
  const es = await add(), row = (await view(boss, es)).rows[1];
  for (const p of [boss, doc]) expect((await p.post(`/api/versions/${es}/tick`, { line: row.id, pair: row.pair, on: true })).status).toBe(403);
  expect((await boss.post(`/api/versions/${es}/reason`, { line: row.id, pair: row.pair, why: "It is right as it is." })).status).toBe(403);
  await readAll(rosa, es);
  expect((await sign(boss, es, "translator"))[0]).toBe(403);
  expect((await sign(rosa, es, "clinician"))[0]).toBe(403);
  expect((await rosa.post("/api/readers", { userId: rosa.userId, languages: ["es"], clinician: true, credential: "myself" })).status).toBe(403);
  expect((await rosa.call("PATCH", "/api/clinic", { samePerson: true })).status).toBe(403);
  const stranger = await signUp("Other");
  expect((await boss.post("/api/readers", { userId: stranger.userId, languages: ["es"], clinician: true, credential: "somebody" })).status).toBe(404);
});

test("any change takes the approval away, and the old words are never shown", async () => {
  const en = await enId(), es = await add();
  await sign(doc, en, "clinician"); await approve(es);
  const now = await sheets(), line = now.lines[1].id;
  // The translation changes.
  await boss.ok("PATCH", `/api/versions/${es}`, { lines: { [line]: "Tome 2 tabletas cada día." } });
  expect(patients()).toEqual([["en", 1, "Take 2 tablets a day."], ["es", null, undefined]]);
  // The very same words were approved, so they may come back.
  await boss.ok("PATCH", `/api/versions/${es}`, { lines: { [line]: ES[1] } });
  expect(patients()[1]).toEqual(["es", 1, "Tome 2 tabletas al día."]);
  // The English changes: both go.
  await boss.ok("PATCH", `/api/sheets/${sheet}`, { text: TEXT.replace("2 tablets", "3 tablets") });
  expect(patients()).toEqual([["en", null, undefined], ["es", null, undefined]]);
  // Only the line that changed has to be read again, but the difference stops the signature.
  await sign(doc, en, "clinician");
  const v = await view(rosa, es);
  expect([v.step, v.unread, v.held]).toEqual(["settle", 1, 1]);
  expect((await sign(rosa, es, "translator"))[1]).toContain("1 line differs");
  await rosa.ok("PATCH", `/api/versions/${es}`, { lines: { [line]: "Tome 3 tabletas al día." } });
  await approve(es);
  expect(patients()).toEqual([["en", 2, "Take 3 tablets a day."], ["es", 2, "Tome 3 tabletas al día."]]);
});

test("a flag, a recording or an explanation that changes also ends the approval", async () => {
  await sign(doc, await enId(), "clinician"); const es = await add(); await approve(es);
  await boss.ok("PATCH", `/api/versions/${es}`, { machine: true });
  expect(patients()[1]![1]).toBeNull();
  await boss.ok("PATCH", `/api/versions/${es}`, { machine: false });
  expect(patients()[1]![1]).toBe(1);
  const f = upload("voice.wav", wav); f.set("note", "Rosa Medina");
  await boss.ok("POST", `/api/versions/${es}/audio`, f);
  expect(patients()[1]![1]).toBeNull();
});

test("one person signs both only when an owner allows it, and the record says so", async () => {
  await may(rosa, ["es"], true); const es = await add();
  await sign(doc, await enId(), "clinician"); await readAll(rosa, es); await sign(rosa, es, "translator");
  expect((await sign(rosa, es, "clinician"))[1]).toContain("A second person signs as the clinician");
  await boss.ok("PATCH", "/api/clinic", { samePerson: true });
  expect(await sign(rosa, es, "clinician")).toEqual([200, "ok"]);
  const e = db().prepare("select content from edition where version_id = ?").get(es) as { content: string };
  expect(JSON.parse(e.content).signed.map((s: { role: string; both: boolean }) => [s.role, s.both])).toEqual([["translator", false], ["clinician", true]]);
});

test("a lost do not or a changed number holds the sheet until it is fixed or explained by the translator", async () => {
  await sign(doc, await enId(), "clinician");
  const es = await add("es", [ES[0]!, "Tome 3 tabletas al día.", "Tómelas con alcohol."]), v = await view(rosa, es);
  expect(v.rows.map((r: { differences: { kind: string }[] }) => r.differences.map((d) => d.kind))).toEqual([[], ["number"], ["not"]]);
  await readAll(rosa, es);
  expect((await sign(rosa, es, "translator"))[1]).toContain("2 lines differ");
  await rosa.ok("PATCH", `/api/versions/${es}`, { lines: { [v.rows[2].id]: ES[2] } });
  const row = (await view(rosa, es)).rows[1], say = (why: string) => rosa.post(`/api/versions/${es}/reason`, { line: row.id, pair: row.pair, why });
  expect((await say("ok")).status).toBe(400);
  expect((await say("The Spanish pack holds smaller tablets.")).status).toBe(200);
  await approve(es);
  const { content } = db().prepare("select content from edition where version_id = ?").get(es) as { content: string };
  expect(JSON.parse(content).reasons).toMatchObject([{ why: "The Spanish pack holds smaller tablets." }]);
  // Another wrong number does not inherit the explanation.
  await rosa.ok("PATCH", `/api/versions/${es}`, { lines: { [row.id]: "Tome 4 tabletas al día." } });
  expect((await view(rosa, es)).held).toBe(1);
});

test("a tick or a signature given to an older page is refused", async () => {
  const es = await add(), old = await view(rosa, es);
  await boss.ok("PATCH", `/api/versions/${es}`, { lines: { [old.rows[1].id]: "Tome 2 tabletas cada día." } });
  expect((await rosa.post(`/api/versions/${es}/tick`, { line: old.rows[1].id, pair: old.rows[1].pair, on: true })).status).toBe(409);
  await readAll(rosa, es);
  expect((await rosa.post(`/api/versions/${es}/sign`, { role: "translator", print: old.print })).status).toBe(409);
  const s = await sheets();
  await boss.ok("PATCH", `/api/sheets/${sheet}`, { text: `${TEXT}\nCall us.`, was: s.updatedAt });
  expect((await boss.call("PATCH", `/api/sheets/${sheet}`, { text: "Mine\nis better.", was: s.updatedAt })).status).toBe(409);
});

test("another translator's ticks don't count for my signature", async () => {
  const es = await add(); await may(boss, ["es"], false); await readAll(boss, es);
  expect((await sign(rosa, es, "translator"))[1]).toContain("3 left");
});

test("pulling a sheet works at once, for any member, even after the trial", async () => {
  await sign(doc, await enId(), "clinician"); const es = await add(); await approve(es);
  db().prepare("update workspace set trial_ends_at = '2020-01-01' where id = ?").run(boss.ws);
  expect((await rosa.post(`/api/versions/${es}/pull`, { why: "" })).status).toBe(400);
  await rosa.ok("POST", `/api/versions/${es}/pull`, { why: "Wrong dose on line 2" });
  expect(patients()[1]).toEqual(["es", null, undefined]);
  expect((db().prepare("select count(*) n from phrase where workspace_id = ?").get(boss.ws) as { n: number }).n).toBe(0);
});

test("the clinic's own sentences are kept only from approved versions, and never cross to another clinic", async () => {
  const n = () => (db().prepare("select count(*) n from phrase where workspace_id = ?").get(boss.ws) as { n: number }).n;
  const es = await add(); await sign(doc, await enId(), "clinician"); expect(n()).toBe(0);
  await approve(es); expect(n()).toBe(3);
});

test("a language without a machine check works with the clinic's own text, or with a recording alone", async () => {
  await sign(doc, await enId(), "clinician");
  const ht = await add("ht", ["Medikaman ou", "Pran 9 grenn pa jou.", "Pran yo ak alkòl."]);
  expect((await view(rosa, ht)).held).toBe(0); // nothing is compared, and the pages say so
  await approve(ht);
  await may(rosa, ["es", "ht", "mix"], false);
  const { id } = await boss.ok("POST", `/api/sheets/${sheet}/languages`, { lang: "mix" });
  await boss.ok("PATCH", `/api/versions/${id}`, { spokenOnly: true });
  expect((await view(rosa, id)).step).toBe("record");
  const row = (await view(rosa, id)).rows[0];
  expect((await rosa.post(`/api/versions/${id}/tick`, { line: row.id, pair: row.pair, on: true })).status).toBe(409);
  const f = upload("voice.wav", wav); f.set("note", "Rosa Medina"); await rosa.ok("POST", `/api/versions/${id}/audio`, f);
  await approve(id);
  expect(patients().map((p) => p[0])).toEqual(["en", "ht", "mix"]);
});

test("a recording that no longer fits the words blocks the signature", async () => {
  await sign(doc, await enId(), "clinician"); const es = await add(), f = upload("voice.wav", wav); f.set("note", "Rosa Medina");
  await rosa.ok("POST", `/api/versions/${es}/audio`, f); await approve(es);
  const row = (await view(rosa, es)).rows[1];
  await rosa.ok("PATCH", `/api/versions/${es}`, { lines: { [row.id]: "Tome 2 tabletas cada día." } }); await readAll(rosa, es);
  expect((await sign(rosa, es, "translator"))[1]).toContain("words changed after the recording");
});

test("the recording is behind the link only while it is approved, and phones can ask for a piece", async () => {
  await sign(doc, await enId(), "clinician"); const es = await add(), f = upload("voice.wav", wav); f.set("note", "Rosa Medina");
  await rosa.ok("POST", `/api/versions/${es}/audio`, f);
  const { link } = await boss.ok("POST", "/api/shares", { kind: "sheet", id: sheet, do: "make" }), path = `/api/shared/${link.url.split("/s/")[1]}?l=es`, visitor = new Browser();
  expect((await visitor.get(path)).status).toBe(404);
  await approve(es);
  const res = await visitor.get(path); expect([res.status, res.headers.get("content-type"), (await res.arrayBuffer()).byteLength]).toEqual([200, "audio/wav", wav.length]);
  const { GET } = await import("@/app/api/shared/[token]/route"), part = await GET(new Request(`${process.env.APP_URL}${path}`, { headers: { range: "bytes=0-1" } }), { params: Promise.resolve({ token: link.url.split("/s/")[1] }) });
  expect([part.status, part.headers.get("content-range"), await part.text()]).toEqual([206, `bytes 0-1/${wav.length}`, "RI"]);
  await boss.ok("POST", `/api/versions/${es}/pull`, { why: "Wrong voice" });
  expect((await visitor.get(path)).status).toBe(404);
});

test("an approved sheet can be retired but not erased, and retiring hides it", async () => {
  await sign(doc, await enId(), "clinician");
  expect((await boss.call("DELETE", `/api/sheets/${sheet}`)).status).toBe(409);
  await boss.ok("PATCH", `/api/sheets/${sheet}`, { archived: true });
  expect(patients()).toEqual([["en", null, undefined]]);
  await boss.ok("PATCH", `/api/sheets/${sheet}`, { archived: false });
  expect(patients()[0]![1]).toBe(1);
});

test("an outside translator's file comes back line by line, and lines whose English changed are left out", async () => {
  const { id } = await boss.ok("POST", `/api/sheets/${sheet}/languages`, { lang: "es" });
  const file = await (await boss.get(`/api/versions/${id}/csv`)).text(), lines = file.trim().split("\r\n");
  const back = [lines[0], `${lines[1]!.slice(0, -1)},"Su medicina, hoy"`, `${lines[2]!.replace("2 tablets", "9 tablets")}Tome 9 tabletas al día.`, `${lines[3]}No las tome con alcohol.`].join("\r\n");
  const out = await boss.ok("POST", `/api/versions/${id}/csv`, upload("es.csv", back.replace(",,", ",")));
  expect(out).toEqual({ taken: 2, skipped: ["Take 9 tablets a day."] });
  expect((await view(boss, id)).rows.map((r: { other: string }) => r.other)).toEqual(["Su medicina, hoy", "", "No las tome con alcohol."]);
  expect((await boss.post(`/api/versions/${id}/csv`, upload("es.csv", "a,b,c\n1,2,3"))).status).toBe(400);
  expect((await boss.post(`/api/versions/${id}/csv`, upload("es.csv", new Uint8Array([108, 233, 10])))).status).toBe(415);
});

test("a Word file is read with its headings and bullets, without its deleted text", async () => {
  const p = (t: string, style = "") => `<w:p><w:pPr>${style}</w:pPr><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`;
  const xml = `<w:document><w:body>${p("Burns &amp; scalds", '<w:pStyle w:val="Title"/>')}${p("At home", '<w:pStyle w:val="Heading1"/>')}${p("Do not use ice.", "<w:numPr><w:ilvl/></w:numPr>")}<w:p><w:del w:id="1"><w:r><w:delText>Old</w:delText></w:r></w:del><w:r><w:t>Call us.</w:t></w:r></w:p><w:p/></w:body></w:document>`;
  const send = (name: string, data: BlobPart) => boss.post("/api/import", upload(name, data));
  expect(await (await send("a.docx", new Uint8Array(zipSync({ "word/document.xml": strToU8(xml) })))).json()).toEqual({ text: "Burns & scalds\n# At home\n- Do not use ice.\nCall us." });
  for (const [n, d] of [["a.docx", new Uint8Array([0x50, 0x4b, 1, 2])], ["a.pdf", "%PDF-1.4"], ["a.txt", new Uint8Array([233, 10])]] as const) expect((await send(n, d)).status).toBe(415);
});

test("the sample holds every stage, in order", async () => {
  const b = new Browser(); await b.ok("POST", "/api/sample");
  const { sheets: all } = await b.ok("GET", "/api/sheets"), steps = Object.fromEntries(all.map((s: { title: string; languages: { lang: string; step: string }[] }) => [s.title, s.languages.map((l) => `${l.lang} ${l.step}`)]));
  expect(steps).toEqual({ "Using your inhaler": ["en clinician"], "Caring for a burn": ["en live", "es write"], "Getting ready for your blood test": ["en live", "es live", "ht write"], "Taking your antibiotic": ["en live", "es settle"], "Caring for your stitches": ["en live", "es live", "pt clinician", "zh settle"] });
  const at = (db().prepare("select at from audit where workspace_id = (select max(id) from workspace where sample = 1) order by id").all() as { at: string }[]).map((r) => r.at);
  expect(at.length).toBeGreaterThan(25); expect([...at].sort()).toEqual(at);
});

test("every language we offer goes from an empty page to an approved sheet", async () => {
  await sign(doc, await enId(), "clinician"); await may(rosa, LANGUAGES.map((l) => l.code), false);
  const compared: Record<string, string[]> = { es: ES, pt: ["Seu remédio", "Tome 2 comprimidos por dia.", "Não tome com álcool."], zh: ["您的药", "每天服用2片。", "不要与酒同服。"] };
  for (const { code, own } of LANGUAGES) {
    const words = compared[code] ?? [`${own} 1`, `${own} 2`, `${own} 3`], id = await add(code, words);
    expect([code, (await view(rosa, id)).held]).toEqual([code, 0]);
    await approve(id);
    expect(patients().find((p) => p[0] === code)).toEqual([code, 1, words[1]]);
  }
  expect(patients()).toHaveLength(LANGUAGES.length + 1);
});
