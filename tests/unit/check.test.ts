import { expect, test } from "vitest";
import { check } from "@/engine/check";
import { PAPER } from "./paper";

test.each(PAPER)("%s: %s | %s | %s", (lang, english, other, wrong) => {
  const kinds: string[] = check(english, other, lang).map((d) => d.kind);
  if (wrong === "same") expect(kinds).toEqual([]);
  else expect(kinds).toContain(wrong);
});
