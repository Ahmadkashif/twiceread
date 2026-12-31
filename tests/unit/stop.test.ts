import { expect, test } from "vitest";
import { check } from "@/engine/check";
import { HOLD_TUNE } from "./hold-tune";
import { TUNE } from "./stop-tune";

test.each([...TUNE, ...HOLD_TUNE])("stop, %s: %s | %s | %s", (lang, english, other, is) => {
  expect(check(english, other, lang).length > 0).toBe(is === "wrong");
});
