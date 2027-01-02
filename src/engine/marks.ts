import { facts, flat, type Span } from "./facts.ts";
import { GRIP } from "./stop.ts";

export type Mark = { what: "not" | "amount"; at: Span };
const WARN = new RegExp(`(?<![\\p{L}\\d])(?:only|unless|until|stop(?:s|ped|ping)?|keep (?:\\p{L}+ ){0,3}?(?:away|out|off)|stay (?:\\p{L}+ ){0,2}?(?:away|out|off)|don['’]?t|must|instead of|abstain|except|do not|refrain|skip(?:ping)?|pause|withhold|(?:come|get|go) off|leave out|go without|hold(?:ing)?(?!${GRIP})|held|quit|discontinue)(?![\\p{L}\\d])`, "gu");

/**
 * The places in an English line that a reader should look at twice: every "do not", every limit, every amount.
 * This only colors the text. Every line needs the translator's tick, marked or not.
 */
export function marks(english: string): Mark[] {
  const f = facts(english, "en"), list: Mark[] = [
    ...f.not.at.map((at) => ({ what: "not" as const, at })), ...f.stops.filter((s) => s.not || (s.sure && s.way === "stop")).map((s) => ({ what: "not" as const, at: s.at })), ...f.limits.map((l) => ({ what: "not" as const, at: l.at })),
    ...[...flat(english).matchAll(WARN)].map((m) => ({ what: "not" as const, at: [m.index!, m.index! + m[0].length] as Span })),
    ...[...f.numbers.filter((n) => !(n.value === 1 && !n.unit)), ...f.times, ...f.dates, ...f.phones, ...f.weekdays, ...f.periods].map((x) => ({ what: "amount" as const, at: x.at })),
  ];
  const out: Mark[] = [];
  for (const m of list.sort((a, b) => a.at[0] - b.at[0] || b.at[1] - a.at[1])) {
    const last = out.at(-1);
    if (!last || m.at[0] >= last.at[1]) out.push({ what: m.what, at: [...m.at] });
    else if (m.what === "not" || last.what === m.what) { last.what = m.what; last.at[1] = Math.max(last.at[1], m.at[1]); }
  }
  return out;
}
