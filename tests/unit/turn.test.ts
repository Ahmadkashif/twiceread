import { expect, test } from "vitest";
import { check } from "@/engine/check";
import { tell } from "@/engine/tell";
import { TURN_TUNE } from "./turn-tune";

test.each(TURN_TUNE)("turned, %s: %s | %s | %s", (lang, english, other, is) => {
  expect(check(english, other, lang).length > 0).toBe(is === "wrong");
});
test("a right line with two parts passes", () => {
  expect(check("Take your usual medicines unless we told you not to.", "Tome sus medicinas de siempre, a menos que le hayamos dicho que no.", "es")).toEqual([]);
});
test("a held line says which word was lost", () => {
  expect(tell(check("Do not drive if you feel unwell.", "Maneje si no se siente bien.", "es")[0])).toBe("The English says “do not”. This line doesn’t.");
  expect(tell(check("Keep out of reach of children.", "Manténgalo al alcance de los niños.", "es")[0])).toBe("The English says “Keep out of reach”. This line doesn’t.");
  expect(tell(check("Only take it if you have pain.", "Tómelo si tiene dolor.", "es")[0])).toBe("The English says “Only”. This line doesn’t.");
});

test("gives one reason for one lost “do not”", () => {
  const found = check("Do not take more than 4 tablets in 24 hours.", "Tome más de 4 tabletas en 24 horas.", "es");
  expect(found.map((d) => [d.kind, d.other])).toEqual([["not", "más de"]]);
});
