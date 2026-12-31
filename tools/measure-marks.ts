/** How many English sentences with a warning phrase get a mark? node tools/measure-marks.ts <folder> <dev|held> */
import { readFileSync } from "node:fs";
import { marks } from "../src/engine/marks.ts";
const [folder, part] = process.argv.slice(2);
const rows = JSON.parse(readFileSync(`${folder}/es.${part}.json`, "utf8")) as { en: string }[];
// Typed here on purpose, not shared with the finder.
const phrases: Record<string, RegExp> = { "do not": /\bdo not\b|\bdon['’]?t\b/i, not: /\bnot\b/i, avoid: /\bavoid/i, never: /\bnever\b/i, stop: /\bstop\b/i, unless: /\bunless\b/i, without: /\bwithout\b/i, "only if / only when": /\bonly (if|when)\b/i, "no more than": /\bno more than\b|\bnot more than\b/i, "keep / stay away": /\b(keep|stay)\b.*\b(away|out of|off)\b/i, "refuse / prohibit / forbid": /\b(refus|prohibit|forbid|forbad)/i, "refrain / instead": /\brefrain|\binstead\b/i, no: /\bno\b/i, "in-, un- words": /\b(unable|unsafe|impossible|incapable|inadvisable)\b/i };
for (const [name, re] of Object.entries(phrases)) {
  const has = rows.filter((r) => re.test(r.en)), missed = has.filter((r) => !marks(r.en).some((m) => m.what === "not"));
  console.log(`${name}: ${has.length - missed.length} of ${has.length} marked`, part === "dev" ? missed.slice(0, 3).map((m) => m.en) : "");
}
