# How it compares, and what it misses

The code is in `src/engine/`. It has no web or database code, and the same functions run in the browser and on the server. There is no trained model in it and no outside service.

## The comparison

For the English line and its translation, `facts.ts` collects numbers (digits and words), units, times, dates and negations ("do not", "never", "without", "no more than" and so on) with word lists for each language in `words.ts`. `stop.ts` finds what a line says about stopping or going on. `check.ts` puts them side by side. Anything on one side only is a difference, and the line is held.

It works in Spanish, Brazilian Portuguese and Simplified Chinese, because those are the ones we could test. No other language gets a check.

## The paper cases

87 pairs were written before the check existed, with the right answer beside each: lost and added "do not", a changed dose, unit, time or date, numbers as words, decimal commas, and correct lines that must pass. They are in `tests/unit/paper.ts`. It passes all 87. They were used to build it, so they prove nothing about new text.

## The test

**Text.** [TICO-19](https://tico-19.github.io/), health sentences that professionals translated during the pandemic, CC0. Its development part (683 pairs of up to 25 English words for each language) was used to adjust the word lists. Its test part (1,370 pairs for each language) was left alone.

**Planted errors.** The program takes one negation out of the translation, or changes one number, or changes one unit. A correct pair with no change shows how often good work is held.

**Scored once.** The code was frozen, then run one time on the test part. That is the score in the three tables below. The check was changed after it, so these numbers belong to the first version: see the two sections on "stop" and on "hold" and "skip". The simple way beside it compares the digits in both lines and nothing else.

### A lost "do not"

| | Caught | Missed | Digits only |
|---|---|---|---|
| Chinese | **48 of 66 (72.7%)** | 18 | 4 |
| Spanish | **107 of 127 (84.3%)** | 20 | 1 |
| Portuguese | **95 of 108 (88.0%)** | 13 | 2 |

### Changed numbers and units

| | Caught | Digits only |
|---|---|---|
| Number, Spanish | 262 of 262 | 262 |
| Number, Portuguese | 263 of 263 | 263 |
| Number, Chinese | 287 of 290 | **290** |
| Unit, Spanish | 52 of 52 | 5 |
| Unit, Portuguese | 49 of 49 | 3 |
| Unit, Chinese | 136 of 140 | 85 |

On numbers, comparing digits does as well, and in Chinese slightly better. The word lists earn their place on negations and units.

### Correct lines held anyway

| | This check | Digits only |
|---|---|---|
| Spanish | 72 of 1,370 (5.3%) | 21 (1.5%) |
| Portuguese | 75 of 1,370 (5.5%) | 21 (1.5%) |
| Chinese | 152 of 1,370 (11.1%) | 190 (13.9%) |

## "Stop", added after the test

A review after the test found a hole. The first check let "stop" differ without a word:

- "Stop taking ibuprofen 7 days before surgery." could become "Tome ibuprofeno 7 días antes de la cirugía."
- "Do not stop taking it." could become "Deje de tomarlo."

Both turn a medicine around, and the planted errors above never tried it.

**What changed.** "Stop" and "do not stop" have a rule of their own, in `stop.ts`. "Stop taking it" needs a stop word on the other side, or a plain "do not take it". "Do not stop" needs a "do not stop" too, or a "keep taking it". It works both ways, so a "stop" that only the translation has is held as well. "Until the bleeding stops", "bus stop" and "stop by the front desk" are no instructions, so they ask for nothing.

**New sentences.** The maker of the check wrote them, in two sets. 114 pairs were used to build the rule (`tests/unit/stop-tune.ts`). 59 others (`tests/unit/stop-held.ts`) were written before the rule, put aside, and run once after it was frozen:

| 59 pairs put aside | Wrong ones held | First check | Digits only | Right ones held by mistake |
|---|---|---|---|---|
| Spanish | 10 of 10 | 2 of 10 | 0 | 0 of 12 |
| Portuguese | 8 of 8 | 3 of 8 | 0 | 0 of 9 |
| Chinese | 10 of 10 | 1 of 10 | 0 | 1 of 10 |

This is a kind test. One maker wrote the sentences and the rule, on the same day, and the sentences are short. Expect less from real mistakes.

**A second look at the TICO-19 sentences.** The changed check was run on the same 1,370 pairs, only to see whether it stops more good lines. They are no longer unseen, so this is not a new score.

| | First check, unseen | Changed check, second look |
|---|---|---|
| Correct lines held, Spanish | 72 (5.3%) | 72 (5.3%) |
| Correct lines held, Portuguese | 75 (5.5%) | 75 (5.5%) |
| Correct lines held, Chinese | 152 (11.1%) | 151 (11.0%) |
| Lost "do not" caught, Spanish | 107 of 127 | 107 of 127 |
| Lost "do not" caught, Portuguese | 95 of 108 | 94 of 108 |
| Lost "do not" caught, Chinese | 48 of 66 | 48 of 66 |

Numbers and units came out the same. The rule made one lost "não" harder to see: "interrompida" now counts as a stop word.

## "Hold" and "skip", added after that

"Hold your insulin the morning of surgery" and "Skip the morning dose" could still become "take". So a second rule covers "hold", "skip", "pause", "come off", "leave out" and "go without". They count as a stop only with a medicine, a dose or a treatment beside them. "Hold the inhaler upright", "hold your breath" and "skip to page 2" ask for nothing. "Do not skip a dose" works the other way round, like "do not stop". When it isn't clear what is meant, as in "Hold your Lantus tonight" with a name the check doesn't know, the line is not held, but the word is bold in the English.

Again the maker of the check wrote all the sentences, and knew them while writing the rule. 74 pairs were used to build it (`tests/unit/hold-tune.ts`). 50 others (`tests/unit/hold-held.ts`) were sealed before the rule existed and run once after it was frozen:

| 50 pairs put aside | Wrong ones held | With only the "stop" rule | Digits only | Right ones held by mistake | With only the "stop" rule |
|---|---|---|---|---|---|
| Spanish | 8 of 8 | 2 of 8 | 0 | 1 of 11 | 4 of 11 |
| Portuguese | 6 of 6 | 3 of 6 | 0 | 2 of 9 | 5 of 9 |
| Chinese | 7 of 7 | 2 of 7 | 0 | 1 of 9 | 5 of 9 |

The four right lines that it held by mistake:

- "If it is almost time for the next dose, skip the missed dose." with "no tome la dosis olvidada". It counts "missed dose" as well.
- "Hold your insulin if you are not eating." with "Não use a insulina se não estiver comendo". Two "nots" are too many for it.
- "Come off the steroids over 2 weeks." with "Pare os corticoides aos poucos, em 2 semanas". It reads "over 2 weeks" as "more than 2 weeks".
- "Leave out the noon tablet." with "中午那片药不要吃". It misses the noon.

They were not repaired, because a rule that is changed after its test has no test.

**A later look at the TICO-19 sentences.** Run a third time with both rules, only to see whether more good lines are stopped. Not unseen. Correct lines held: Spanish 72, Portuguese 75, Chinese 151. Lost "do not" caught: 107, 94 and 48. All are the same as in the second look. The 59 "stop" pairs also gave the same result again.

**What still gets past,** tried after the freeze:

- **Two medicines that trade places.** "Skip the aspirin and take the insulin" can become "take the aspirin and skip the insulin". The check sees one "skip" on each side. Only a careful reader catches this.
- A medicine name that it doesn't know: "Hold your Lantus tonight" can become "Póngase Lantus esta noche". "Hold" is bold in the English.
- "Skip it on the day of surgery", when the line doesn't name the medicine. "Skip" is bold.
- Still other words: "Cut out the evening dose", "Stay off blood thinners", "Give up aspirin", "Put the pills away", "Fast for 8 hours".
- "Until the bleeding stops" that becomes "until it bleeds", and "your last pill" that becomes "your pill".

**Good lines it stops for no reason:** "Hold the pills in a cool place", and "Take every dose" with "No omita ninguna dosis" ("do not skip any dose").

## What the test does not show

- **Real mistakes may be caught less often.** The errors were planted with many of the words that the check looks for.
- What gets past: "recommend against", "nonessential", "unclear", and a sentence with two negations that loses one.
- A wrong word that is neither a number nor a negation is not noticed at all. "Left arm" can become "leg".
- The sentences are about COVID-19, with up to 25 English words. A clinic's handout is shorter and plainer. We haven't measured how that changes the numbers.
- One maker wrote the check and the test program.
- No clinic has used Twiceread.

If the check is improved, it needs new sentences for a new score. This score stays here beside it.

## The marks in the English

`marks.ts` marks negations, limits and amounts in the English. On the 1,370 test sentences, which it had not seen, run once with the first version. The changed one gives the same counts:

| Word | Marked | Word | Marked |
|---|---|---|---|
| any "not" | 117 of 122 | unless | 3 of 3 |
| do not | 16 of 16 | without | 32 of 32 |
| avoid | 17 of 18 | only if, only when | 2 of 2 |
| never | 5 of 5 | keep away, stay away | 3 of 3 |
| stop | 6 of 6 | refrain, instead | 5 of 7 |
| no | 56 of 56 | refuse, forbid | 0 of 1 |

"No more than" didn't occur. It isn't 100%, so the translator ticks every line and not only the marked ones.

## Sentences used again

The English must be the same, character for character, after spaces are tidied. Then the approved translation is offered. A sentence that is close is shown with the words that differ marked, and it is never filled in by itself.

## Run the test again

`node tools/measure-stop.ts stop held` and `node tools/measure-stop.ts hold held` run the pairs about stopping. `tools/measure.ts` and `tools/measure-marks.ts` run the changed check on TICO-19, so they print the later look and not the first score. Those sentences are not in this folder. Make a file for each language and part, such as `es.held.json`, with a list of `{ "id", "en", "to" }`, and give the tools its folder.

## The first real test to run

Take ten handouts that one clinic has already translated. A qualified translator reads each one and writes down every mistake, without seeing what the check said. Then count the mistakes that the check held, the ones it let through, and the good lines it stopped.
