import { createHash } from "node:crypto";
import { check, type Difference } from "./check.ts";
import { checked } from "./languages.ts";
import type { Line } from "./sheet.ts";

export type Tick = { pair: string; by: string; name: string; at: string };
export type Reason = Tick & { why: string };
export type Role = "translator" | "clinician";
export type Signature = { id: string; role: Role; user_id: string; name: string; credential: string; print: string; both_roles: number; withdrawn_at: string | null; withdrawn_by: string | null; withdrawn_why: string | null; created_at: string; signed_on: string; withdrawn_on: string | null };
/** One language of a sheet as it stands. */
export type Work = {
  lang: string; lines: Record<string, string>; ticks: Record<string, Tick>; reasons: Record<string, Reason>;
  machine: boolean; spokenOnly: boolean; audio: string | null; audioOf: string | null;
};
export type Row = Line & { other: string; pair: string; differences: Difference[]; reason: Reason | null; tick: Tick | null };

const hash = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex");
/** The English and the translation of one line. A tick or a reason holds only for the pair it was given to. */
export const pairOf = (w: Pick<Work, "lang" | "spokenOnly" | "audio">, english: string, other: string) => hash([w.lang, english, w.spokenOnly ? `heard:${w.audio}` : other]).slice(0, 24);
/** The words a recording was made for. When they change, the recording no longer fits. */
export const wordsOf = (lines: Line[], w: Pick<Work, "lang" | "lines" | "spokenOnly">) => hash(lines.map((l) => (w.lang === "en" || w.spokenOnly ? l.text : (w.lines[l.id] ?? ""))));

/** One print for everything a reader sees and a signer relies on. Any change gives another print, and so ends every signature. */
export function printOf(lines: Line[], w: Work): string {
  return hash([w.lang, w.spokenOnly, w.machine, w.audio, lines.map((l) => {
    const other = w.lines[l.id] ?? "", r = w.reasons[l.id];
    return [l.kind, !!l.more, l.text, other, r && r.pair === pairOf(w, l.text, other) ? r.why : ""];
  })]);
}
/** The newest standing signature for a role, if it was given to exactly this content. */
export const standing = (signatures: Signature[], role: Role, print: string) => signatures.filter((s) => s.role === role && s.print === print && !s.withdrawn_at).at(-1) ?? null;

export function isLive(lang: string, print: string, signatures: Signature[]) {
  return !!standing(signatures, "clinician", print) && (lang === "en" || !!standing(signatures, "translator", print));
}

const seen = new Map<string, Difference[]>();
function differences(english: string, other: string, lang: string): Difference[] {
  if (!checked(lang)) return [];
  const key = `${lang}\n${english}\n${other}`; let d = seen.get(key);
  if (!d) { d = check(english, other, lang); if (seen.size > 20_000) seen.clear(); seen.set(key, d); }
  return d;
}
export function rowsOf(lines: Line[], w: Work): Row[] {
  return lines.map((l) => {
    const other = w.lines[l.id] ?? "", pair = pairOf(w, l.text, other), r = w.reasons[l.id], t = w.ticks[l.id];
    return { ...l, other, pair, differences: w.lang === "en" || w.spokenOnly || !other ? [] : differences(l.text, other, w.lang), reason: r?.pair === pair ? r : null, tick: t?.pair === pair ? t : null };
  });
}

export type Step = "write" | "settle" | "record" | "read" | "translator" | "clinician" | "live";
export type State = { print: string; step: Step; rows: Row[]; empty: number; held: number; unread: number; staleAudio: boolean; translator: Signature | null; clinician: Signature | null; live: boolean };
/** Where one language stands and what comes next. `reader` counts only that person's own ticks. */
export function stateOf(lines: Line[], w: Work, signatures: Signature[], reader?: string): State {
  const print = printOf(lines, w), rows = rowsOf(lines, w), translator = standing(signatures, "translator", print), clinician = standing(signatures, "clinician", print), live = isLive(w.lang, print, signatures);
  const empty = w.lang === "en" || w.spokenOnly ? 0 : rows.filter((r) => !r.other).length, held = rows.filter((r) => r.differences.length && !r.reason).length;
  const unread = w.lang === "en" ? 0 : rows.filter((r) => !r.tick || (reader && r.tick.by !== reader)).length, staleAudio = !!w.audio && w.audioOf !== wordsOf(lines, w);
  const step: Step = live ? "live" : empty ? "write" : w.spokenOnly && !w.audio ? "record" : held ? "settle" : staleAudio ? "record" : w.lang !== "en" && !translator ? (unread ? "read" : "translator") : "clinician";
  return { print, step, rows, empty, held, unread, staleAudio, translator, clinician, live };
}
