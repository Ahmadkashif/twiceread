import { facts, flat, type Facts, type Num, type Span } from "./facts.ts";
import { turned, unwell } from "./turn.ts";
import { ENGLISH, type Checked } from "./words.ts";

export type Kind = "not" | "stop" | "number" | "unit" | "often" | "limit" | "order" | "time" | "date" | "phone" | "english" | "empty";
export type Difference = { kind: Kind; english: string; other: string; from: Span[]; to: Span[] };
export const KINDS: Record<Kind, string> = {
  not: "A “do not”", stop: "A “stop”", number: "A number", unit: "A unit", often: "How often", limit: "At most or at least", order: "Before or after, left or right",
  time: "A time of day", date: "A date", phone: "A phone number", english: "English left in", empty: "Nothing written",
};

/** Units that translators change freely: "1 tablet" may become "1". A lost "mg" is never free. */
const FREE = new Set(["tablet", "cup", "time", "year", "m", "in", "ft", "cm"]);
const cut = (text: string, at?: Span) => (at ? text.slice(...at).trim() : "");

export function check(english: string, other: string, lang: Exclude<Checked, "en">): Difference[] {
  if (!other.trim()) return english.trim() ? [{ kind: "empty", english: "", other: "", from: [], to: [] }] : [];
  // "Unwell" and "no se siente bien" say the same, so that "no" isn't counted.
  const ill = unwell(flat(english), flat(other), lang), hide = (t: string, list: Span[]) => list.reduce((x, [i, j]) => x.slice(0, i) + "\u0001".repeat(j - i) + x.slice(j), flat(t));
  const masked = { a: hide(english, ill.a), b: hide(other, ill.b) };
  const found: Difference[] = [], a = facts(masked.a, "en"), b = facts(masked.b, lang);
  const say = (kind: Kind, from?: Span | Span[], to?: Span | Span[]) => {
    const list = (x?: Span | Span[]): Span[] => !x || !x.length ? [] : Array.isArray(x[0]) ? x as Span[] : [x as Span];
    const f = list(from), t = list(to);
    found.push({ kind, english: f.map((s) => cut(english, s)).join(", "), other: t.map((s) => cut(other, s)).join(", "), from: f, to: t });
  };

  // "Do not"
  const room = range(a, b);
  if (room.a[1] < room.b[0] || room.a[0] > room.b[1]) say("not", a.not.at, b.not.at);
  if (stopLost(a, b) || stopLost(b, a)) say("stop", heard(a), heard(b));

  // Which instruction does the "do not" belong to?
  if (ill.turned) say("not");
  if (!found.length) for (const t of turned(flat(english), flat(other), lang, a, b, masked)) say("not", t.from, t.to);

  // Limits: "at most" against "at least".
  const ways = (x: Facts) => ({ up: x.limits.some((l) => l.way === "up"), down: x.limits.some((l) => l.way === "down") });
  const wa = ways(a), wb = ways(b);
  if (wa.up !== wb.up || wa.down !== wb.down) {
    const negated = a.limits.some((l) => l.negated), kept = b.limits.some((l) => l.way === "down") || b.not.least > 0;
    say(negated && !kept ? "not" : "limit", a.limits.map((l) => l.at), b.limits.map((l) => l.at));
    // The same "do not" named twice: keep the message that shows both sides.
    const last = found.at(-1)!;
    if (last.to.length) for (const d of found.slice(0, -1)) if (d.kind === "not" && last.kind === "not" && !d.to.length && String(d.from) === String(last.from)) found.splice(found.indexOf(d), 1);
  }

  numbers(a.numbers, b.numbers, say);

  // How often: a different period, or a dose that lost its "a day".
  const pa = new Set(a.periods.map((p) => p.unit)), pb = new Set(b.periods.map((p) => p.unit));
  for (const n of b.numbers) if (n.value === 24 && n.unit === "hour") pb.add("day");
  const dosed = a.numbers.some((n) => n.unit === "time") || a.periods.some((p) => p.counted);
  if ((pa.size && pb.size && ![...pa].some((p) => pb.has(p))) || (dosed && pa.size && !pb.size)) say("often", a.periods.map((p) => p.at), b.periods.map((p) => p.at));

  // Before and after, left and right: only a plain contradiction.
  const x = a.order, y = b.order;
  if ((x.before && !x.after && y.after && !y.before) || (x.after && !x.before && y.before && !y.after) || (x.left && !x.right && y.right && !y.left) || (x.right && !x.left && y.left && !y.right)) say("order");

  pairs(a.times, b.times, (p, q) => p.minute === q.minute || (!(p.sure && q.sure) && p.minute % 720 === q.minute % 720), (p, q) => say("time", p?.at, q?.at));
  pairs(a.dates, b.dates, (p, q) => p.month === q.month && p.day === q.day, (p, q) => say("date", p?.at, q?.at));
  const months = (x: Facts) => [...x.months, ...x.dates.map((d) => d.month)], ma = months(a), mb = months(b);
  if (ma.length && mb.length && !ma.some((m) => mb.includes(m)) && !a.dates.length) say("date");
  pairs(a.weekdays, b.weekdays, (p, q) => p.day === q.day, (p, q) => say("date", p?.at, q?.at));
  pairs(a.phones, b.phones, (p, q) => p.digits === q.digits, (p, q) => say("phone", p?.at, q?.at));

  const left = untranslated(english, other);
  if (left) say("english", undefined, left);
  return found;
}

const heard = (x: Facts): Span[] => x.stops.filter((s) => s.sure || s.not || s.bare).map((s) => s.at);
/** An instruction to stop, or not to stop, that the other side doesn't have. "Do not take it" may stand in for "stop taking it". */
function stopLost(a: Facts, b: Facts): boolean {
  const has = (x: Facts, way: "stop" | "go", sure = false) => x.stops.filter((s) => s.way === way && (s.sure || !sure)).length;
  // "If you miss a dose, skip it" needs two: the miss can't stand in for the skip.
  const sure = has(a, "stop", true), lost = sure ? sure + a.stops.filter((s) => s.missed).length - has(b, "stop") : 0;
  return (lost > 0 && lost > b.clear - a.clear) || has(a, "go", true) > has(b, "go")
    // "Keep using it" that became "stop using it", next to a "stop" of another kind.
    || (has(a, "go") > has(b, "go") && has(b, "stop", true) > has(a, "stop", true) + a.clear);
}
/** The least and the most "do nots" on each side. A stop that the other side lacks may have become a "do not". */
function range(a: Facts, b: Facts) {
  const side = (x: Facts, y: Facts): [number, number] => {
    const free = (f: Facts) => f.stops.filter((s) => s.way === "stop" && !s.bare && !s.missed).length, all = (f: Facts) => f.stops.filter((s) => s.way === "stop" || (s.not && !s.sure)).length;
    const open = x.stops.filter((s) => s.way === "go" && s.not && !s.sure).length, needs = Math.max(0, y.stops.filter((s) => s.way === "go" && !(s.not && !s.sure)).length - x.stops.filter((s) => s.way === "go" && s.sure).length);
    return [x.not.least - Math.min(open, needs), x.not.most + Math.max(0, free(x) - all(y))];
  };
  return { a: side(a, b), b: side(b, a) };
}

function pairs<T>(a: T[], b: T[], same: (p: T, q: T) => boolean, tell: (p?: T, q?: T) => void) {
  const rest = [...b], alone: T[] = [];
  for (const p of a) { const i = rest.findIndex((q) => same(p, q)); if (i < 0) alone.push(p); else rest.splice(i, 1); }
  for (let i = 0; i < Math.max(alone.length, rest.length); i++) tell(alone[i], rest[i]);
}

function numbers(a: Num[], b: Num[], say: (kind: Kind, from?: Span, to?: Span) => void) {
  const rest = [...b], alone: Num[] = [];
  const order = [...a].sort((p, q) => Number(q.unit !== null) - Number(p.unit !== null));
  for (const p of order) {
    let i = rest.findIndex((q) => q.value === p.value && q.unit === p.unit);
    if (i < 0) i = rest.findIndex((q) => q.value === p.value && (q.unit === null || p.unit === null));
    if (i < 0) i = rest.findIndex((q) => q.value === p.value);
    if (i < 0) { if (!(p.value === 1 && (p.loose || b.some((q) => q.value === 1)))) alone.push(p); continue; }
    const [q] = rest.splice(i, 1);
    if (p.unit !== q.unit && !(FREE.has(p.unit ?? "tablet") && FREE.has(q.unit ?? "tablet"))) say("unit", p.at, q.at);
  }
  const extra = rest.filter((q) => !(q.value === 1 && (q.loose || a.some((p) => p.value === 1))));
  for (let i = 0; i < Math.max(alone.length, extra.length); i++) say("number", alone[i]?.at, extra[i]?.at);
}

/** Three English words in a row that also stand in the English sentence, one of them a word like "the" or "with". */
function untranslated(english: string, other: string): Span | null {
  const words = (t: string) => [...flat(t).matchAll(/[a-z][a-z'’-]*/g)].map((m) => ({ w: m[0], at: [m.index!, m.index! + m[0].length] as Span }));
  const from = ` ${words(english).map((x) => x.w).join(" ")} `, to = words(other);
  for (let i = 0; i + 2 < to.length; i++) {
    const three = to.slice(i, i + 3);
    if (three.some((x) => ENGLISH.has(x.w)) && from.includes(` ${three.map((x) => x.w).join(" ")} `)) {
      let end = i + 2;
      while (to[end + 1] && from.includes(` ${to.slice(i, end + 2).map((x) => x.w).join(" ")} `)) end++;
      return [to[i].at[0], to[end].at[1]];
    }
  }
  return null;
}
