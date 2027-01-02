/** The pairs about "stop" about "hold" and "skip", and about turned instructions that the maker wrote. node tools/measure-stop.ts <stop|hold|turn> <tune|held>, and turn again */
import { check } from "../src/engine/check.ts";
import { HOLD_HELD } from "../tests/unit/hold-held.ts";
import { HOLD_TUNE } from "../tests/unit/hold-tune.ts";
import { HELD } from "../tests/unit/stop-held.ts";
import { TUNE } from "../tests/unit/stop-tune.ts";
import { TURN_AGAIN } from "../tests/unit/turn-again.ts";
import { TURN_HELD } from "../tests/unit/turn-held.ts";
import { TURN_TUNE } from "../tests/unit/turn-tune.ts";
const [set, part] = process.argv.slice(2), list = set === "turn" ? (part === "held" ? TURN_HELD : part === "again" ? TURN_AGAIN : TURN_TUNE) : set === "hold" ? (part === "held" ? HOLD_HELD : HOLD_TUNE) : part === "held" ? HELD : TUNE, digits = (t: string) => (t.match(/\d+/g) ?? []).sort().join(" ");
for (const lang of ["es", "pt", "zh"] as const) {
  const rows = list.filter((r) => r[0] === lang).map((r) => ({ r, held: check(r[1], r[2], lang) })), bad = rows.filter((x) => x.r[3] === "wrong"), good = rows.filter((x) => x.r[3] === "same");
  console.log(`${lang}: wrong held ${bad.filter((x) => x.held.length).length} of ${bad.length} (digits only ${bad.filter((x) => digits(x.r[1]) !== digits(x.r[2])).length}), right held by mistake ${good.filter((x) => x.held.length).length} of ${good.length}`);
  for (const x of [...bad.filter((x) => !x.held.length), ...good.filter((x) => x.held.length)]) console.log(`   ${x.r[3]}: ${x.r[1]} | ${x.r[2]}`, x.held.map((d) => `${d.kind} [${d.english}|${d.other}]`).join("; "));
}
