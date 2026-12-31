/**
 * Measures the check on professional translations that are not in this repository.
 * node tools/measure.ts <folder with es.dev.json ...> <dev|held> [--show es]
 * Each pair is judged twice: as the translator left it, and with one planted mistake.
 */
import { readFileSync } from "node:fs";
import { check, type Kind } from "../src/engine/check.ts";

type Row = { en: string; to: string; id: string };
type Lang = "es" | "pt" | "zh";
const [folder, part, , show] = process.argv.slice(2), WORDS = 25;
let seed = 12; const random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];

/** The simple way: are the same digits on both sides? */
const digits = (t: string) => (t.replace(/covid-?\s?19|2019/gi, "").match(/\d+/g) ?? []).sort().join(" ");
const simple = (en: string, to: string) => digits(en) !== digits(to);

const swap = (to: string, from: RegExp, by: (m: string) => string) => {
  const all = [...to.matchAll(from)]; if (!all.length) return null;
  const m = pick(all), next = to.slice(0, m.index!) + by(m[0]) + to.slice(m.index! + m[0].length);
  return next === to ? null : next;
};
const NOT: Record<Lang, RegExp> = { es: /(?<!\p{L})no\s+(?!s[oó]lo|obstante)/giu, pt: /(?<!\p{L})não\s+(?!s[oó]|apenas)/giu, zh: /请勿|不要|不能|不得|不应|没有|不会|无法|不可|不是/g };
const UNITS: Record<Lang, Record<string, string>> = {
  es: { horas: "días", días: "semanas", semanas: "meses", meses: "semanas", minutos: "horas", segundos: "minutos", mg: "mcg", ml: "mg", años: "meses" },
  pt: { horas: "dias", dias: "semanas", semanas: "meses", meses: "semanas", minutos: "horas", segundos: "minutos", mg: "mcg", ml: "mg", anos: "meses" },
  zh: { 小时: "天", 天: "周", 周: "个月", 分钟: "小时", 秒: "分钟", 毫克: "微克", 毫升: "毫克", 个月: "周", 年: "个月" },
};
const PLANT: Partial<Record<Kind, (to: string, lang: Lang) => string | null>> = {
  not: (to, lang) => swap(to, NOT[lang], (m) => (/^[A-ZÑ]/.test(m) ? "" : lang === "zh" && m === "没有" ? "有" : lang === "zh" && m === "不是" ? "是" : lang === "zh" && /^不[会能可应]/.test(m) ? m.slice(1) : "")),
  number: (to) => swap(to, /(?<![\p{L}\d.,-])\d+(?:[.,]\d+)?(?![\d.,-]|\p{L}*\d)/gu, (m) => (m.length > 1 && random() < 0.5 ? m.slice(0, -1) : String(Number(m.replace(",", ".")) + 1 + Math.floor(random() * 8)))),
  unit: (to, lang) => swap(to, new RegExp(lang === "zh" ? `(?<=[\\d一二两三四五六七八九十]\\s*)(?:${Object.keys(UNITS.zh).join("|")})` : `(?<=(?:\\d|dos|tres|cuatro|cinco|seis|siete|diez|dois|duas|três|quatro|sete|dez)\\s)(?:${Object.keys(UNITS[lang]).join("|")})(?!\\p{L})`, "gu"), (m) => UNITS[lang][m]),
};

console.log(`${part}: sentences of up to ${WORDS} English words\n`);
for (const lang of ["es", "pt", "zh"] as Lang[]) {
  const rows = (JSON.parse(readFileSync(`${folder}/${lang}.${part}.json`, "utf8")) as Row[]).map((r) => ({ ...r, en: r.en.replaceAll("&lt;", "<").replaceAll("&gt;", ">").trim(), to: r.to.replaceAll("&lt;", "<").replaceAll("&gt;", ">").trim() })).filter((r) => r.en.split(/\s+/).length <= WORDS && r.to);
  let held = 0, plain = 0; const why: Record<string, number> = {}, clean: Row[] = [];
  for (const r of rows) {
    const d = check(r.en, r.to, lang); if (simple(r.en, r.to)) plain++;
    if (!d.length) { clean.push(r); continue; }
    held++; for (const k of new Set(d.map((x) => x.kind))) why[k] = (why[k] ?? 0) + 1;
    if (show === lang) console.log(`${d.map((x) => `${x.kind} [${x.english}|${x.other}]`).join("; ")}\n   ${r.en}\n   ${r.to}`);
  }
  console.log(`${lang}: ${rows.length} true pairs. Held without cause at most ${held} (${(100 * held / rows.length).toFixed(1)}%), digits only ${plain} (${(100 * plain / rows.length).toFixed(1)}%)`, JSON.stringify(why));
  for (const [kind, plant] of Object.entries(PLANT)) {
    let n = 0, caught = 0, right = 0, easy = 0; const missed: string[] = [];
    for (const r of rows) {
      const bad = plant(r.to, lang); if (bad === null) continue; n++;
      const d = check(r.en, bad, lang), was = check(r.en, r.to, lang).length > 0;
      if (d.length) caught++; else missed.push(`${r.en}\n   ${bad}`);
      if (!was && d.length) right++;
      if (simple(r.en, bad)) easy++;
    }
    console.log(`   planted ${kind}: caught ${caught} of ${n} (${(100 * caught / n).toFixed(1)}%), digits only ${easy}. Of these, ${right} were clean before.`);
    if (show === `${lang}-${kind}`) console.log(missed.map((m) => ` - ${m}`).join("\n"));
  }
}
