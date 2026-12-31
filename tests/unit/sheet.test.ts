import { expect, test } from "vitest";
import { alike, carry, changes, exact, near, parse, sentences, write } from "@/engine/sheet";
import { hints } from "@/engine/plain";
import { marks } from "@/engine/marks";

const TEXT = `Caring for your stitches

Keep the bandage dry for 24 hours. Do not take a bath until Dr. Lee says it's fine. Take 0.5 mL at 8 p.m. Then rest.

Call us if
- The cut is red or hot
- You have a fever over 100.4 °F. Do not wait.
1. Wash your hands.`;

test("a handout becomes one line for each sentence, and goes back to the same text", () => {
  const lines = parse(TEXT);
  expect(lines.map((l) => `${l.kind}${l.more ? "+" : ""} ${l.text}`)).toEqual(["t Caring for your stitches", "p Keep the bandage dry for 24 hours.", "p+ Do not take a bath until Dr. Lee says it's fine.", "p+ Take 0.5 mL at 8 p.m.", "p+ Then rest.", "h Call us if", "li The cut is red or hot", "li You have a fever over 100.4 °F.", "li+ Do not wait.", "li 1. Wash your hands."]);
  expect(parse(write(lines))).toEqual(lines);
});
test("nothing is lost when sentences are cut", () => {
  for (const t of [TEXT, "Take 1.5 mL. 2 times a day.", "Use it e.g. at night. Stop! Is it red? Call 555-0142."]) expect(sentences(t.replace(/\s+/g, " ")).join(" ")).toBe(t.replace(/\s+/g, " ").trim());
});
test("lines keep their ids through an edit", () => {
  let n = 0; const id = () => `n${n++}`, old = carry([], parse(TEXT), id);
  const now = carry(old, parse(TEXT.replace("24 hours", "48 hours").replace("Then rest.", "").replace("Call us if", "Call us right away if")), id);
  expect(now.map((l) => l.id)).toEqual(["n0", "n1", "n2", "n3", "n5", "n6", "n7", "n8", "n9"]);
  expect(changes("Keep it dry for 24 hours.", "Keep it dry for 48 hours.").filter((p) => p.new).map((p) => p.text)).toEqual(["48"]);
});
test("an approved sentence is used again only when it is the same to the letter", () => {
  const bank = [{ english: "Take 5 mL twice a day.", other: "Tome 5 ml dos veces al día." }];
  expect(exact("Take 5 mL twice a day.", bank)?.other).toBe("Tome 5 ml dos veces al día.");
  for (const e of ["Take 5 mL twice a day", "Take 5 ml twice a day.", "Take 15 mL twice a day."]) expect(exact(e, bank)).toBeUndefined();
  expect(near("Take 15 mL twice a day.", bank)).toHaveLength(1);
  expect(near("Wash your hands.", bank)).toEqual([]);
  expect(alike("a b", "a b")).toBe(1);
});
test("hard words and long sentences are pointed out, and nothing is rewritten", () => {
  expect(hints("Discontinue the medication and contact your physician.").map((h) => h.what)).toEqual(["“Discontinue”", "“contact your physician”"]);
  expect(hints("Take one tablet a day.")).toEqual([]);
});
test("warnings and amounts are marked in the English", () => {
  const t = "Do not take more than 4 tablets a day. Stop if you itch. Keep it away from children.";
  expect(marks(t).map((m) => t.slice(...m.at))).toEqual(["Do not take more than", "4 tablets", "a day", "Stop", "Keep it away"]);
});
