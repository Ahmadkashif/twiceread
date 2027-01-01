import { randomUUID } from "node:crypto";
import { LANGUAGES, language } from "../engine/languages.ts";
import { carry, type Line, parse, write } from "../engine/sheet.ts";
import { isLive, pairOf, printOf, type Reason, type Role, type Signature, type State, stateOf, type Tick, type Work, wordsOf } from "../engine/state.ts";
import { db } from "../server/db.ts";
import { notFound, Oops } from "../server/errors.ts";
import { assertRoom } from "../server/plans.ts";
import type { Scoped } from "../server/scoped.ts";
import { today } from "../server/zone.ts";

export type Desk = { id: string; data: Scoped };
export type Person = Desk & { userId: string; userName: string; sample?: boolean; record: (action: string, subject?: string | null, before?: unknown, after?: unknown) => void };
export type SheetRow = { id: string; title: string; lines: string; archived_at: string | null; created_at: string; updated_at: string };
export type VersionRow = { id: string; sheet_id: string; lang: string; lines: string; machine: number; spoken_only: number; ticks: string; reasons: string; audio: string | null; audio_of: string | null; audio_note: string | null; created_at: string; updated_at: string };
export type ReaderRow = { id: string; user_id: string; name: string; languages: string; clinician: number; credential: string };
export type Clinic = { phone: string; same_person: number };
export type EditionRow = { id: string; sheet_id: string; version_id: string; lang: string; no: number; print: string; content: string; created_at: string; approved_on: string };
export type Printed = { title: string; lines: (Line & { other: string })[]; spokenOnly: boolean; machine: boolean; audio: string | null; audioNote: string | null; signed: { role: Role; name: string; credential: string; at: string; on?: string; both: boolean }[]; reasons: { english: string; other: string; why: string; name: string }[] };
export type Phrase = { id: string; lang: string; english: string; other: string; version_id: string; sheet_title: string; approved_by: string; created_at: string; approved_on: string };
/** The clinic's day of a signature in a printed record. Records from before the day was saved showed the UTC day. */
export const signedOn = (x: Printed["signed"][number]) => x.on ?? x.at.slice(0, 10);

export const MAX_LINES = 300;
export const linesOf = (s: SheetRow) => JSON.parse(s.lines) as Line[];
export const workOf = (v: VersionRow): Work => ({ lang: v.lang, lines: JSON.parse(v.lines), ticks: JSON.parse(v.ticks), reasons: JSON.parse(v.reasons), machine: !!v.machine, spokenOnly: !!v.spoken_only, audio: v.audio, audioOf: v.audio_of });
const signaturesOf = (d: Desk, versionId: string) => d.data.list<Signature>("signature", { where: { version_id: versionId }, limit: 5000 });

/* The clinic and its readers */
export function clinicOf(d: Desk): Clinic { return d.data.list<Clinic>("clinic")[0] ?? { phone: "", same_person: 0 }; }
export function saveClinic(d: Desk, given: Partial<Clinic>): Clinic {
  const old = d.data.list<Clinic & { id: string }>("clinic")[0];
  return old ? d.data.update<Clinic>("clinic", old.id, given) : d.data.insert<Clinic>("clinic", given);
}
export const readersOf = (d: Desk) => d.data.list<ReaderRow>("reader", { limit: 500 });
export const readerOf = (d: Desk, userId: string) => readersOf(d).find((r) => r.user_id === userId);
export const reads = (r: ReaderRow | undefined, lang: string) => !!r && (JSON.parse(r.languages) as string[]).includes(lang);
export function saveReader(p: Person, given: { userId: string; languages: string[]; clinician: boolean; credential: string }) {
  const member = db().prepare("select u.name from member m join user u on u.id = m.userId where m.organizationId = ? and m.userId = ?").get(p.id, given.userId) as { name: string } | undefined;
  if (!member) throw notFound("That person");
  const languages = LANGUAGES.map((l) => l.code).filter((c) => given.languages.includes(c)), on = languages.length > 0 || given.clinician;
  if (on && given.credential.trim().length < 3) throw new Oops(400, "Say what makes this person qualified. It is shown under every sheet they sign.");
  const old = readerOf(p, given.userId), row = { languages: JSON.stringify(languages), clinician: Number(given.clinician), credential: given.credential.trim() };
  const now = old ? p.data.update<ReaderRow>("reader", old.id, row) : p.data.insert<ReaderRow>("reader", { user_id: given.userId, ...row });
  p.record("signer.saved", member.name, old && { languages: old.languages, clinician: old.clinician, credential: old.credential }, row);
  return now;
}

/* Sheets */
export const getSheet = (d: Desk, id: string) => d.data.get<SheetRow>("sheet", id, "That sheet");
export const versionsOf = (d: Desk, sheetId: string) => d.data.list<VersionRow>("version", { where: { sheet_id: sheetId } }).sort((a, b) => Number(b.lang === "en") - Number(a.lang === "en") || a.created_at.localeCompare(b.created_at));
export const getVersion = (d: Desk, id: string) => d.data.get<VersionRow>("version", id, "That language");
export const editionsOf = (d: Desk, versionId: string) => d.data.list<EditionRow>("edition", { where: { version_id: versionId }, order: "no", desc: true });
const read = (text: string) => {
  const lines = parse(text);
  if (lines.length < 2) throw new Oops(400, "Put the title on the first line and the text under it.");
  if (lines.length > MAX_LINES) throw new Oops(400, `That is ${lines.length} sentences. A sheet can hold ${MAX_LINES}. Split it into two sheets.`);
  if (lines[0]!.text.length > 200) throw new Oops(400, "The first line is the title. Keep it under 200 letters.");
  return lines;
};
const newLine = () => randomUUID().slice(0, 8);

export function addSheet(p: Person, text: string): SheetRow {
  const lines = carry([], read(text), newLine);
  assertRoom(p.id, "sheets");
  return db().transaction(() => {
    const s = p.data.insert<SheetRow>("sheet", { title: lines[0]!.text, lines: JSON.stringify(lines) });
    p.data.insert("version", { sheet_id: s.id, lang: "en" });
    p.record("sheet.added", s.title);
    return s;
  })();
}
/** Changes the English. Translations stay beside their sentences, and every approval that covered the old words ends by itself. */
export function editSheet(p: Person, id: string, text: string, was?: string): SheetRow {
  const s = getSheet(p, id), old = linesOf(s);
  if (was && was !== s.updated_at) throw new Oops(409, "Someone else changed this sheet while you were writing. Copy your text, reload the page and try again.", "changed");
  const lines = carry(old, read(text), newLine);
  if (JSON.stringify(lines) === s.lines) return s;
  p.record("english.changed", lines[0]!.text, write(old), write(lines));
  return p.data.update<SheetRow>("sheet", id, { title: lines[0]!.text, lines: JSON.stringify(lines) });
}
export function archiveSheet(p: Person, id: string, on: boolean) {
  const s = getSheet(p, id);
  if (!!s.archived_at === on) return s;
  if (!on) assertRoom(p.id, "sheets");
  p.record(on ? "sheet.retired" : "sheet.brought back", s.title);
  return p.data.update<SheetRow>("sheet", id, { archived_at: on ? new Date().toISOString() : null });
}
export function removeSheet(p: Person, id: string) {
  const s = getSheet(p, id);
  if (p.data.list("edition", { where: { sheet_id: id }, limit: 1 }).length) throw new Oops(409, "This sheet was approved before, so its record stays. Take it out of use instead.");
  p.data.remove("sheet", id); p.record("sheet.deleted", s.title);
}

/* Languages of a sheet */
export function addLanguage(p: Person, sheetId: string, lang: string): VersionRow {
  const s = getSheet(p, sheetId);
  if (!LANGUAGES.some((l) => l.code === lang)) throw new Oops(400, "Choose a language from the list.");
  if (versionsOf(p, sheetId).some((v) => v.lang === lang)) throw new Oops(409, `${language(lang).name} is already on this sheet.`);
  p.record("language.added", `${s.title}, ${language(lang).name}`);
  return p.data.insert<VersionRow>("version", { sheet_id: sheetId, lang });
}
export function removeLanguage(p: Person, id: string) {
  const v = getVersion(p, id), s = getSheet(p, v.sheet_id);
  if (v.lang === "en") throw new Oops(409, "The English stays. The other languages are checked against it.");
  if (editionsOf(p, id).length) throw new Oops(409, "This language was approved before, so its record stays. Pull it instead, and nobody will see it.");
  p.data.remove("version", id); p.record("language.removed", `${s.title}, ${language(v.lang).name}`);
}
const named = (s: SheetRow, v: VersionRow) => `${s.title}, ${language(v.lang).name}`;
const open = (d: Desk, id: string) => { const v = getVersion(d, id), s = getSheet(d, v.sheet_id); return { v, s, lines: linesOf(s), work: workOf(v) }; };
const notEnglish = (v: VersionRow) => { if (v.lang === "en") throw new Oops(409, "Change the English on its own page."); };

export function writeLines(p: Person, id: string, given: Record<string, string>): VersionRow {
  const { v, s, lines, work } = open(p, id), next = { ...work.lines }; let n = 0;
  notEnglish(v);
  for (const [line, text] of Object.entries(given)) {
    if (!lines.some((l) => l.id === line)) throw new Oops(409, "The English of this sheet changed. Reload the page.", "changed");
    const clean = text.replace(/\s+/g, " ").trim();
    if (clean === (next[line] ?? "")) continue;
    if (clean) next[line] = clean; else delete next[line];
    n++;
  }
  if (!n) return v;
  const touched = Object.keys(given);
  p.record("translation.changed", named(s, v), Object.fromEntries(touched.map((k) => [k, work.lines[k] ?? ""])), Object.fromEntries(touched.map((k) => [k, next[k] ?? ""])));
  return p.data.update<VersionRow>("version", id, { lines: JSON.stringify(next) });
}
export function setFlags(p: Person, id: string, { machine, spokenOnly }: { machine?: boolean; spokenOnly?: boolean }): VersionRow {
  const { v, s } = open(p, id); notEnglish(v);
  if (machine !== undefined) p.record(machine ? "marked as from a translation tool" : "marked as written by a person", named(s, v));
  if (spokenOnly !== undefined) p.record(spokenOnly ? "marked as recording only" : "marked as written and spoken", named(s, v));
  return p.data.update<VersionRow>("version", id, { ...(machine === undefined ? {} : { machine: Number(machine) }), ...(spokenOnly === undefined ? {} : { spoken_only: Number(spokenOnly) }) });
}
const qualified = (p: Person, lang: string) => {
  if (!reads(readerOf(p, p.userId), lang)) throw new Oops(403, `Only someone listed as a qualified ${language(lang).name} translator can do that. An owner sets this under People.`, "not_reader");
};
export function tick(p: Person, id: string, line: string, pair: string, on: boolean) {
  const { v, lines, work } = open(p, id), l = lines.find((x) => x.id === line); notEnglish(v); qualified(p, v.lang);
  if (!l || pairOf(work, l.text, work.lines[line] ?? "") !== pair) throw new Oops(409, "This line changed while you were reading. Reload the page and read it again.", "changed");
  if (on && !work.spokenOnly && !work.lines[line]) throw new Oops(409, "This line has no translation yet.");
  if (on && work.spokenOnly && !work.audio) throw new Oops(409, "Add the recording first, then listen to it line by line.");
  const ticks: Record<string, Tick> = { ...work.ticks };
  if (on) ticks[line] = { pair, by: p.userId, name: signName(p), at: new Date().toISOString() }; else delete ticks[line];
  return p.data.update<VersionRow>("version", id, { ticks: JSON.stringify(ticks) });
}
export function settle(p: Person, id: string, line: string, pair: string, why: string) {
  const { v, s, lines, work } = open(p, id), l = lines.find((x) => x.id === line); notEnglish(v); qualified(p, v.lang);
  if (!l || pairOf(work, l.text, work.lines[line] ?? "") !== pair) throw new Oops(409, "This line changed while you were reading. Reload the page and read it again.", "changed");
  const reasons: Record<string, Reason> = { ...work.reasons }, clean = why.trim();
  if (clean) {
    if (clean.length < 10) throw new Oops(400, "Write a full reason. The clinician reads it before signing.");
    reasons[line] = { pair, why: clean, by: p.userId, name: signName(p), at: new Date().toISOString() };
  } else delete reasons[line];
  p.record(clean ? "difference.explained" : "explanation.removed", named(s, v), undefined, clean || undefined);
  return p.data.update<VersionRow>("version", id, { reasons: JSON.stringify(reasons) });
}
export function setAudio(p: Person, id: string, audio: string | null, note: string | null) {
  const { v, s, lines, work } = open(p, id);
  p.record(audio ? "recording.added" : "recording.removed", named(s, v));
  return p.data.update<VersionRow>("version", id, { audio, audio_note: note, audio_of: audio ? wordsOf(lines, work) : null });
}

/* Signing */
const signName = (p: Person) => (p.sample ? readerOf(p, p.userId)?.name || p.userName : p.userName);
export const viewOf = (d: Desk, v: VersionRow, s = getSheet(d, v.sheet_id), reader?: string): State => stateOf(linesOf(s), workOf(v), signaturesOf(d, v.id), reader);
/** The same, as this person needs it: a translator sees which lines they still have to read themselves. */
export const viewFor = (p: Person, v: VersionRow, s?: SheetRow): State => viewOf(p, v, s, reads(readerOf(p, p.userId), v.lang) ? p.userId : undefined);
export const liveNow = (d: Desk, v: VersionRow, s: SheetRow) => !s.archived_at && isLive(v.lang, printOf(linesOf(s), workOf(v)), signaturesOf(d, v.id));

export function sign(p: Person, id: string, role: Role, print: string): { signature: Signature; edition: EditionRow | null } {
  const { v, s, lines, work } = open(p, id), me = readerOf(p, p.userId), clinic = clinicOf(p), name = language(v.lang).name;
  if (s.archived_at) throw new Oops(409, "This sheet is out of use. Bring it back first.");
  if (role === "translator") { notEnglish(v); qualified(p, v.lang); }
  else if (!me?.clinician) throw new Oops(403, "Only someone listed as a clinician can do that. An owner sets this under People.", "not_reader");
  const st = stateOf(lines, work, signaturesOf(p, id), role === "translator" ? p.userId : undefined);
  if (st.print !== print) throw new Oops(409, "The sheet changed since you opened it. Reload the page and read it again.", "changed");
  if (role === "translator" ? st.translator : st.clinician) throw new Oops(409, "This is signed already.");
  if (st.empty) throw new Oops(409, `${st.empty} ${st.empty === 1 ? "line has" : "lines have"} no translation yet.`);
  if (st.held) throw new Oops(409, `${st.held} ${st.held === 1 ? "line differs" : "lines differ"} from the English. Fix ${st.held === 1 ? "it" : "them"} or write why ${st.held === 1 ? "it is" : "they are"} right.`);
  if (work.spokenOnly && !work.audio) throw new Oops(409, "Add the recording first.");
  if (st.staleAudio) throw new Oops(409, "The words changed after the recording was made. Record it again or remove it.");
  if (role === "translator" && st.unread) throw new Oops(409, `Tick every line first. ${st.unread} left for you to read.`);
  if (role === "clinician") {
    if (!clinic.phone) throw new Oops(409, "Add the clinic's phone number under People first. Patients see it on every sheet.");
    if (v.lang !== "en") {
      if (!st.translator) throw new Oops(409, `A qualified ${name} translator signs first.`);
      const en = versionsOf(p, s.id).find((x) => x.lang === "en")!;
      if (!liveNow(p, en, s)) throw new Oops(409, "Approve the English first.");
      if (st.translator.user_id === p.userId && !clinic.same_person) throw new Oops(403, "You signed as the translator. A second person signs as the clinician. An owner can allow one person to do both, under People.", "same_person");
    }
  }
  const both = role === "clinician" && st.translator?.user_id === p.userId, day = today(p);
  return db().transaction(() => {
    const signature = p.data.insert<Signature>("signature", { version_id: id, role, user_id: p.userId, name: signName(p), credential: me!.credential, print, both_roles: both, signed_on: day });
    p.record(role === "translator" ? "signed as translator" : both ? "signed as clinician too" : "signed as clinician", named(s, v));
    if (role === "translator") return { signature, edition: null };
    const signers = [st.translator, signature].filter((x) => !!x);
    const content: Printed = {
      title: s.title, lines: lines.map((l) => ({ ...l, other: work.lines[l.id] ?? "" })), spokenOnly: work.spokenOnly, machine: work.machine, audio: work.audio, audioNote: v.audio_note,
      signed: signers.map((x) => ({ role: x.role, name: x.name, credential: x.credential, at: x.created_at, on: x.signed_on, both: !!x.both_roles })),
      reasons: st.rows.filter((r) => r.differences.length && r.reason).map((r) => ({ english: r.text, other: r.other, why: r.reason!.why, name: r.reason!.name })),
    };
    const edition = p.data.insert<EditionRow>("edition", { sheet_id: s.id, version_id: id, lang: v.lang, no: (editionsOf(p, id)[0]?.no ?? 0) + 1, print, content: JSON.stringify(content), approved_on: day });
    if (v.lang !== "en" && !work.spokenOnly) for (const l of lines) remember(p, { lang: v.lang, english: l.text, other: work.lines[l.id]!, version_id: id, sheet_title: s.title, approved_by: `${st.translator!.name} and ${signature.name}`, approved_on: day });
    return { signature, edition };
  })();
}
/** Takes an approved language away from patients at once. Anyone in the clinic can. Its sentences leave the clinic's memory too. */
export function withdraw(p: Person, id: string, why: string) {
  const { v, s } = open(p, id);
  if (!liveNow(p, v, s)) throw new Oops(409, "Patients can't see this one now.");
  if (why.trim().length < 5) throw new Oops(400, "Say in a few words what is wrong.");
  db().transaction(() => {
    db().prepare("update signature set withdrawn_at = ?, withdrawn_on = ?, withdrawn_by = ?, withdrawn_why = ? where version_id = ? and workspace_id = ? and withdrawn_at is null").run(new Date().toISOString(), today(p), signName(p), why.trim(), id, p.id);
    db().prepare("delete from phrase where version_id = ? and workspace_id = ?").run(id, p.id);
    p.record("pulled from patients", named(s, v), undefined, why.trim());
  })();
}

/* The clinic's own approved sentences */
function remember(d: Desk, row: Omit<Phrase, "id" | "created_at">) {
  db().prepare(`insert into phrase (id, workspace_id, lang, english, other, version_id, sheet_title, approved_by, approved_on) values (?, ?, ?, ?, ?, ?, ?, ?, ?)
    on conflict (workspace_id, lang, english) do update set other = excluded.other, version_id = excluded.version_id, sheet_title = excluded.sheet_title, approved_by = excluded.approved_by, approved_on = excluded.approved_on, created_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`)
    .run(randomUUID(), d.id, row.lang, row.english, row.other, row.version_id, row.sheet_title, row.approved_by, row.approved_on);
}
export const phrasesOf = (d: Desk, lang: string) => d.data.list<Phrase>("phrase", { where: { lang }, desc: true, limit: 20_000 });

/* What stands where */
export type Entry = { sheet: SheetRow; versions: { v: VersionRow; st: State; last: EditionRow | null }[] };
export function overview(d: Desk, { archived = false } = {}): Entry[] {
  return d.data.list<SheetRow>("sheet", { desc: true, limit: 5000 }).filter((s) => !!s.archived_at === archived).map((sheet) => ({ sheet, versions: versionsOf(d, sheet.id).map((v) => ({ v, st: viewOf(d, v, sheet), last: editionsOf(d, v.id)[0] ?? null })) }));
}
/** What changed between the last approved edition and now, line by line. */
export function sinceApproved(st: State, last: EditionRow) {
  const was = JSON.parse(last.content) as Printed, before = new Map(was.lines.map((l) => [l.id, l]));
  const out: { what: "english" | "other" | "new" | "gone"; before: string; after: string }[] = [];
  for (const r of st.rows) {
    const b = before.get(r.id); before.delete(r.id);
    if (!b) out.push({ what: "new", before: "", after: r.text });
    else { if (b.text !== r.text) out.push({ what: "english", before: b.text, after: r.text }); if (b.other !== r.other) out.push({ what: "other", before: b.other, after: r.other }); }
  }
  for (const b of before.values()) out.push({ what: "gone", before: b.text, after: "" });
  return out;
}

/* What a patient's link shows */
export type Public = { lang: string; edition: { no: number; approvedOn: string; content: Printed } | null };
/** Every language that was ever approved. The content is there only while the approval stands, so old words can never be shown. */
export function forPatients(d: Desk, sheet: SheetRow): Public[] {
  return versionsOf(d, sheet.id).flatMap((v) => {
    const all = editionsOf(d, v.id); if (!all.length) return [];
    const print = printOf(linesOf(sheet), workOf(v)), e = liveNow(d, v, sheet) ? all.find((x) => x.print === print) : undefined;
    return [{ lang: v.lang, edition: e ? { no: e.no, approvedOn: e.approved_on, content: JSON.parse(e.content) as Printed } : null }];
  });
}
