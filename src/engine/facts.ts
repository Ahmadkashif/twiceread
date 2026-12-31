import { clear, stops, type Stop } from "./stop.ts";
import { LEXICON, MONTHS, WEEKDAYS, type Checked, type Unit } from "./words.ts";

export type Span = [from: number, to: number];
export type Num = { value: number; unit: Unit | null; loose: boolean; at: Span };
export type Facts = {
  numbers: Num[];
  /** Minutes after midnight. "sure" is false when the text doesn't say morning or afternoon. */
  times: { minute: number; sure: boolean; at: Span }[];
  dates: { month: number; day: number; at: Span }[];
  weekdays: { day: number; at: Span }[];
  /** Months named without a day. */
  months: number[];
  phones: { digits: string; at: Span }[];
  periods: { unit: string; counted: boolean; at: Span }[];
  limits: { way: "up" | "down"; negated: boolean; at: Span }[];
  /** How many times the text says "do not": at least, and at most when "or" and "ni" may carry it on. */
  not: { least: number; most: number; at: Span[] };
  /** What the text says about stopping, and how many plain "do not take" it has besides. */
  stops: Stop[]; clear: number;
  order: { before: boolean; after: boolean; left: boolean; right: boolean };
};

const L = "(?<![\\p{L}\\d])", R = "(?![\\p{L}\\d])";
const HALF: Record<Checked, string> = { en: "half", es: "medi[oa]|la mitad|mitad", pt: "mei[oa]|a metade|metade", zh: "一半|半" };
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const longest = (list: string[]) => [...list].sort((a, b) => b.length - a.length).map(escape).join("|");

/** Same length as the text, so that every place found can be shown in the original. */
export const flat = (text: string) => [...text].map((c) => {
  const low = c.toLowerCase(), code = c.codePointAt(0)!;
  if (code >= 0xff10 && code <= 0xff19) return String(code - 0xff10);
  if (c === "％") return "%"; if (c === "：") return ":"; if (c === "\u00a0" || c === "\u202f") return " "; if (c === "–" || c === "—" || c === "‑") return "-";
  return low.length === c.length ? low : c;
}).join("");

function digits(raw: string, lang: Checked): number {
  raw = raw.replace(/\s/g, "");
  const point = LEXICON[lang].point, groups = raw.split(/[.,]/);
  if (groups.length === 1) return Number(raw);
  const last = groups.at(-1)!, mark = raw[raw.length - last.length - 1];
  const threes = groups.slice(1).every((g) => g.length === 3) && groups[0].length <= 3 && groups[0] !== "0";
  const grouping = threes && (groups.length > 2 || (point === "decimal" ? mark === "," : point === "group" ? mark === "." : true));
  return grouping ? Number(groups.join("")) : Number(`${groups.slice(0, -1).join("")}.${last}`);
}

function worded(words: string[], lang: Checked): number {
  const { numbers, times } = LEXICON[lang]; let total = 0, now = 0;
  for (const word of words) {
    if (word in numbers) now += numbers[word];
    else if (word in times) { const by = times[word]; if (by === 100) now = (now || 1) * 100; else { total += (now || 1) * by; now = 0; } }
  }
  return total + now;
}
function chinese(text: string): number {
  const { numbers, times } = LEXICON.zh; let total = 0, part = 0, digit = 0;
  if ([...text].every((c) => c in numbers)) return Number([...text].map((c) => numbers[c]).join(""));
  for (const c of text) {
    if (c in numbers) digit = numbers[c];
    else { const by = times[c]; if (by >= 1e4) { total += (part + digit || 1) * by; part = 0; } else part += (digit || 1) * by; digit = 0; }
  }
  return total + part + digit;
}
const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };

export function facts(text: string, lang: Checked): Facts {
  const lex = LEXICON[lang], zh = lang === "zh";
  let s = flat(text);
  const l = zh ? "" : L, r = zh ? "" : R;
  const out: Facts = { numbers: [], times: [], dates: [], weekdays: [], months: [], phones: [], periods: [], limits: [], not: { least: 0, most: 0, at: [] }, stops: stops(s, lang), clear: 0, order: { before: false, after: false, left: false, right: false } };
  out.clear = clear(s, lang, out.stops);
  /** Reads every match, then blanks it so that nothing is counted twice. A handler that returns false leaves it. */
  const pull = (source: string | RegExp, handle: (m: RegExpMatchArray, at: Span) => boolean | void) => {
    const re = typeof source === "string" ? new RegExp(source, "gu") : source;
    for (const m of [...s.matchAll(re)]) {
      const at: Span = [m.index!, m.index! + m[0].length];
      if (handle(m, at) !== false) s = s.slice(0, at[0]) + "\u0001".repeat(m[0].length) + s.slice(at[1]);
    }
  };
  // "Do not stop" has its own rule in check.ts, so its "do not" isn't counted a second time.
  for (const x of out.stops) if (x.not && x.sure) s = s.slice(0, x.at[0]) + "\u0001".repeat(x.at[1] - x.at[0]) + s.slice(x.at[1]);
  // Names that hold a number but state no amount.
  pull(/2019\s*年?(?:新型)?冠状病毒(?:疾?病)?|(?<=(?:coronavirus|disease|enfermedad|doença)(?: (?:por|del?|do) coronav[ií]rus)?\s)2019|covid-?\s?19|sars-cov-2|(?<![a-z\u00c0-\u024f\d])[a-z]+-?\d+[a-z\d]*(?![a-z\d])/giu, () => {});

  pull(/(?<![\d])(?:\+?1[-. ]?)?(?:\(\d{3}\)\s?|\d{3}[-. ])?\d{3}[-.]\d{4}(?!\d)/gu, (m, at) => {
    const d = m[0].replace(/\D/g, ""); out.phones.push({ digits: d.length === 11 && d[0] === "1" ? d.slice(1) : d, at });
  });

  WEEKDAYS[lang].forEach((w, day) => pull(zh ? `(?<![\\d每上下]\\s*)${w}(?!次)` : `${L}${w}${R}`, (_, at) => { out.weekdays.push({ day, at }); }));
  if (zh) pull("(\\d{1,2})\\s*月\\s*(\\d{1,2})\\s*[日号]", (m, at) => { out.dates.push({ month: +m[1], day: +m[2], at }); });
  else {
    const months = MONTHS[lang as "en"], short = months.map((m) => m.slice(0, 3)), any = longest([...months, ...(lang === "en" ? [...short, "sept"] : [])]);
    const month = (w: string) => { const i = months.indexOf(w); return (i < 0 ? short.indexOf(w.slice(0, 3)) : i) + 1; };
    pull(`${L}(\\d{1,2})(?:st|nd|rd|th|º|°)?\\s+(?:of\\s+|de\\s+)?(${any})${R}`, (m, at) => { out.dates.push({ month: month(m[2]), day: +m[1], at }); });
    pull(`${L}(${any})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?${R}(?![.,]\\d)`, (m, at) => { out.dates.push({ month: month(m[1]), day: +m[2], at }); });
  }

  if (zh) pull("(?<!个|\\d)(\\d{1,2})\\s*月(?!\\d|\\s*大|龄)", (m) => { out.months.push(+m[1]); });
  else MONTHS[lang as "en"].forEach((w, i) => { if (new RegExp(lang === "en" && (w === "may" || w === "march") ? `${L}(?:in|by|until|since|of|early|late|mid|from) ${w}${R}` : `${L}${w}${R}`, "u").test(s)) out.months.push(i + 1); });

  const clock = (h: number, m: number, half: "am" | "pm" | null, at: Span) => {
    if (h > 24 || m > 59) return false;
    if (half === "pm" && h < 12) h += 12; if (half === "am" && h === 12) h = 0;
    out.times.push({ minute: (h % 24) * 60 + m, sure: half !== null || h > 12, at });
  };
  if (zh) pull("(上午|早上|早晨|凌晨|中午|下午|晚上|夜里)?(\\d{1,2}|[一二两三四五六七八九十]{1,3})(?::(\\d{2})|[点时](?!间)(?:(\\d{1,2})分|(半))?)", (m, at) =>
    !m[1] && !/\d/.test(m[2]) && !m[4] && !m[5] ? false : clock(/\d/.test(m[2]) ? +m[2] : chinese(m[2]), m[5] ? 30 : +(m[3] ?? m[4] ?? 0), m[1] ? (/上午|早|凌晨/.test(m[1]) ? "am" : m[1] === "中午" && +m[2] === 12 ? "pm" : "pm") : null, at));
  else {
    const am = "a\\.?\\s?m\\.?|(?:de|da|in) (?:la |the )?(?:mañana|manhã|morning|madrugada)", pm = "p\\.?\\s?m\\.?|(?:de|da|in|at) (?:la |the )?(?:tarde|noche|noite|afternoon|evening|night)";
    pull(`${L}(\\d{1,2})(?::(\\d{2})|h(\\d{2})?${R}(?!\\s*\\p{L}*oras))?\\s*(?:(${am})|(${pm}))?(?![\\p{L}\\d%°/])`, (m, at) => {
      const hours = m[0].includes("h") && lang === "pt" || !!m[2];
      if (!hours && !m[4] && !m[5]) return false;
      return clock(+m[1], +(m[2] ?? m[3] ?? 0), m[4] ? "am" : m[5] ? "pm" : null, at);
    });
  }
  pull(zh ? "午夜|半夜" : `${L}(?:midnight|medianoche|meia-noite)${R}`, (_, at) => { out.times.push({ minute: 0, sure: true, at }); });
  pull(zh ? "正午" : `${L}(?:noon|mediodía|meio-dia)${R}`, (_, at) => { out.times.push({ minute: 720, sure: true, at }); });

  // Limits are read before numbers are blanked. "Do not take more than 4" is a limit, not a "do not".
  const numeric = zh ? "[^。，；\\d]{0,6}?[\\d一二两三四五六七八九十半]" : `,?\\s*(?:(?:an?|the|about|un|una|uma|um|unos|unas|l[ao]s?|el|[oa]s?|cerca de)\\s+)?(?:us)?\\$?\\s*(?:\\d|(?:${longest(Object.keys(lex.numbers))})${R})`;
  const limit = (source: string, way: "up" | "down", negated: boolean) => pull(`${l}(?:${source})(?=${numeric})`, (m, at) => { out.limits.push({ way, negated, at }); });
  if (lang === "en") pull(`${L}(?:not|never|\\p{L}+n['’]t|cannot)${R}((?:\\s+[\\p{L}'’]+){0,4}?)\\s+(?:more than|over|exceed)${R}(?=${numeric})`, (m, at) => { out.limits.push({ way: "down", negated: true, at }); });
  if (lang === "es") pull(`${L}(?:no|nunca)${R}((?:\\s+\\p{L}+){0,5}?)\\s+(?:más de|supere|exceda)${R}(?=${numeric})`, (m, at) => { out.limits.push({ way: "down", negated: true, at }); });
  if (lang === "pt") pull(`${L}(?:não|nunca)${R}((?:\\s+\\p{L}+){0,5}?)\\s+(?:mais (?:de|do que|que)|exceda|ultrapasse)${R}(?=${numeric})`, (m, at) => { out.limits.push({ way: "down", negated: true, at }); });
  if (zh) pull("(?:不要|不得|不能|不可|不应|请勿|切勿|勿|别)[^。，；]{0,6}?(?:超过|多于)", (m, at) => { out.limits.push({ way: "down", negated: true, at }); });
  limit(lex.max, "down", false); limit(lex.min, "up", false); limit(lex.over, "up", false); limit(lex.under, "down", false);
  const trail = { en: ["(?<!one )(?:and|or) (?:older|over|more|higher|above|longer|up)", "(?:and|or) (?:younger|under|less|fewer|lower|below)"], es: ["(?<!un[oa]? )(?:o|y) más", "(?:o|y) menos"], pt: ["(?<!uma? )(?:ou|e) mais", "(?:ou|e) menos"], zh: null }[lang];
  if (trail) trail.forEach((w, i) => pull(`${L}${w}${R}`, (_, at) => { out.limits.push({ way: i ? "down" : "up", negated: false, at }); }));
  if (zh) pull("(?<=\\d\\s?|[十百千万亿])多(?!次)", (_, at) => { out.limits.push({ way: "up", negated: false, at }); });
  if (zh) { pull("以上", (_, at) => { out.limits.push({ way: "up", negated: false, at }); }); pull("(?<=[\\d十]\\s?(?:岁|天|片|周|度|%|个月|℃|人|米)?)以下|(?<=[一二三四五六七八九]岁)以下", (_, at) => { out.limits.push({ way: "down", negated: false, at }); }); }

  pull(lang === "en" ? `${L}every other day${R}` : lang === "es" ? `${L}(?:un día sí y otro no|día por medio)${R}` : lang === "pt" ? `${L}(?:dia sim,? dia não|em dias alternados)${R}` : "隔天|隔日|每隔一天", (_, at) => { out.numbers.push({ value: 2, unit: "day", loose: false, at }); });
  if (lang === "en") {
    pull(`${L}once${R}(?=\\s*(?:$|[.,;!]|daily|weekly|only|(?:an?|per|each|every|in)\\s+(?:day|week|month|hour|year|night|morning)))`, (_, at) => { out.numbers.push({ value: 1, unit: "time", loose: false, at }); });
    pull(`${L}twice${R}`, (_, at) => { out.numbers.push({ value: 2, unit: "time", loose: false, at }); });
  } else pull(lang === "es" ? `${L}una vez que${R}|${L}a la vez${R}|${L}de una vez${R}|${L}otra vez${R}|${L}cada vez${R}` : lang === "pt" ? `${L}uma vez que${R}|${L}outra vez${R}|${L}cada vez${R}` : "一次性|再一次|一旦|一些|一般|一样|一起|一直|一定|一切|第一|统一|进一步|万一|(?<!分)之一|一种|一方面|十分|千万|百分百", () => {});

  // Numbers, with the half and the unit that go with them.
  const units = lex.units.map(([, words]) => words).join("|");
  const unitOf = (raw: string | undefined) => raw === undefined ? null : lex.units.find(([, words]) => new RegExp(`^(?:${words})$`, "u").test(raw))?.[0] ?? null;
  const unit = zh ? `\\s*(?:个(?=小时|月|星期|礼拜|钟头))?(${units})?` : `(?:[\\s-]*(${units})${R})?`;
  const add = (value: number, raw: string | undefined, loose: boolean, at: Span) => {
    const u = unitOf(raw);
    if (value === 1 && u && ["day", "week", "month", "hour", "year"].includes(u)) out.periods.push({ unit: u, counted: !loose, at });
    else out.numbers.push({ value: Math.round(value * 1e6) / 1e6, unit: u, loose, at });
  };
  const more = Object.keys(lex.times);
  if (zh) {
    pull("百分之([\\d.]+|[一二两三四五六七八九十百]+)", (m, at) => add(/\d/.test(m[1]) ? digits(m[1], lang) : chinese(m[1]), "%", false, at));
    pull("([一二两三四五六七八九十])分之([一二两三四五六七八九十])", (m, at) => add(chinese(m[2]) / chinese(m[1]), undefined, false, at));
    pull(`(\\d+(?:[.,]\\d+)*)\\s*([十百千万亿]+)?多?${unit}(半)?`, (m, at) => add(digits(m[1], lang) * (m[2] ? [...m[2]].reduce((n, c) => n * lex.times[c], 1) : 1) + (m[4] ? 0.5 : 0), m[3], false, at));
    pull(`([零〇一二两三四五六七八九十百千万亿]+)(?:个(?=半))?${unit.replace("?", "?")}(半)?(小时|个月)?`, (m, at) => {
      if (m[1].length === 1 && !m[2] && !m[3]) { if (m[1] === "一" || m[1] in lex.times) return false; }
      add(chinese(m[1]) + (m[3] ? 0.5 : 0), m[2] ?? m[4], m[1] === "一", at);
    });
    pull(`(?:一半|半)个?(?:${unit})`, (m, at) => { if (!m[1] && !m[0].startsWith("一半")) return false; add(0.5, m[1], false, at); });
  } else {
    const words = longest(Object.keys(lex.numbers)), join = lang === "en" ? "(?:[\\s-]+|\\s+and\\s+)" : lang === "es" ? "(?:\\s+|\\s+y\\s+)" : "(?:\\s+|\\s+e\\s+)";
    const and = lang === "en" ? "and a" : lang === "es" ? "y" : "e", half = lang === "en" ? "half" : lang === "es" ? "medi[oa]" : "mei[oa]";
    const tail = `(?:\\s+(${longest(more)})${R})?(\\s+${and}\\s+${half}${R})?${unit}(\\s+${and}\\s+${half}${R})?`;
    const scale = (w?: string) => w ? lex.times[w] : 1;
    const thirds = { en: [["(one|two|a)[ -]thirds?", 3], ["(one|three|a)[ -](?:quarters?|fourths?)(?! of a century)", 4]], es: [["(un|dos)\\s+tercios?", 3], ["(un|tres)\\s+cuartos?", 4], ["(un|una)\\s+tercera parte", 3]], pt: [["(um|dois)\\s+terços?", 3], ["(um|três)\\s+quartos?", 4]] }[lang as "en"] as [string, number][];
    for (const [w, by] of thirds) pull(`${L}${w}${R}`, (m, at) => add((lex.numbers[m[1]] ?? 1) / by, undefined, false, at));
    pull(`${L}(\\d+)\\s+(\\d)\\/(\\d)${R}${unit}`, (m, at) => add(+m[1] + +m[2] / +m[3], m[4], false, at));
    pull(`${L}(\\d+)?\\s?([½¼¾⅓⅔])${unit}`, (m, at) => add(+(m[1] ?? 0) + FRACTIONS[m[2]], m[3], false, at));
    pull(`${L}(\\d{1,2})\\/(\\d{1,2})${R}${unit}`, (m, at) => add(+m[1] / +m[2], m[3], false, at));
    pull(`(?<![\\p{L}\\d]|\\d[.,])(\\d{1,3}(?: \\d{3})+(?![\\d])(?:,\\d+)?|\\d+(?:[.,]\\d+)*)(?:(?:st|nd|rd|th|º|ª)${R})?${tail}`, (m, at) => add(digits(m[1], lang) * scale(m[2]) + (m[3] || m[5] ? 0.5 : 0), m[4], false, at));
    pull(`${L}((?:${words})(?:${join}(?:${words}|${longest(more)})${R})*|(?:mil|cem)(?=\\s))${R}${tail}`, (m, at) => {
      const list = m[1].split(/[\s-]+/).filter((w) => w in lex.numbers || w in lex.times), value = worded(list, lang) * scale(m[2]) + (m[3] || m[5] ? 0.5 : 0);
      // "dos y tres" and "one two" are two numbers, not a sum.
      const low = list.filter((w) => w in lex.numbers).map((w) => lex.numbers[w]);
      if (list.every((w) => w in lex.numbers) && low.some((n, i) => i > 0 && !(low[i - 1] >= 20 && low[i - 1] % 10 === 0 && n < (low[i - 1] >= 100 ? 100 : 10)))) { low.forEach((n, i) => add(n, i === low.length - 1 ? m[4] : undefined, n === 1, at)); return; }
      add(value, m[4], value === 1 && !(m[4] === "vez" || lang === "en" && !!m[4]), at);
    });
    pull(`${L}(?:${HALF[lang]})${R}(?:\\s+(?:an?|of an?|of the|of|de la|de|una?|uma?))?${unit}`, (m, at) => { if (lang !== "en" && !m[1] && /mei|medi/.test(m[0])) return false; add(0.5, m[1], false, at); });
  }
  // "4 to 6 hours": the first number has the unit of the second.
  out.numbers.sort((a, b) => a.at[0] - b.at[0]);
  for (let i = out.numbers.length - 2; i >= 0; i--) {
    const a = out.numbers[i], b = out.numbers[i + 1];
    if (a.unit === null && b.unit && /^\s*(?:to|or|and|a|o|y|e|ou|-|~|至|到|或)\s*$/.test(flat(text).slice(a.at[1], b.at[0]))) a.unit = b.unit;
  }
  for (const [u, words] of lex.periods) pull(`${l}(?:${words})${r}`, (_, at) => { out.periods.push({ unit: u, counted: false, at }); });

  // "Do not"
  pull(`${l}(?:${lex.ignore})${r}`, () => {});
  pull(`${l}(?:${lex.not})${r}`, (_, at) => { out.not.least++; out.not.at.push(at); });
  if (lex.repeat) { const had = out.not.least > 0; let first = true; pull(`${l}(?:${lex.repeat})${r}`, (m, at) => { if (!had && first && (/nunca|jam[aá]s|nadie|ninguém/.test(m[0]) || /(?:^|[.,;:(¿¡"]|\bque|\ben|\bem|\bpor|\by|\be)\s*$/u.test(s.slice(0, at[0])))) { out.not.least++; first = false; } out.not.at.push(at); }); }
  out.not.most = out.not.least;
  if ((out.not.least || out.stops.some((x) => x.not)) && lex.carry) pull(`${l}(?:${lex.carry})${r}`, () => { out.not.most++; });
  pull(`${l}(?:${lex.soft})${r}`, () => { out.not.most++; });

  const has = (words: string) => new RegExp(`${l}(?:${words})${r}`, "u").test(s);
  out.order = { before: has(lex.before), after: has(lex.after), left: has(lex.left), right: has(lex.right) };
  return out;
}
