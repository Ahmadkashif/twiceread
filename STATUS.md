# Status

Version 0.1, 2026-12-31. Each acceptance criterion in `docs/PRODUCT.md`, with its proof.

| # | What must be true | Proof |
|---|---|---|
| 1 | Two named people sign an exact version first | `tests/api/desk.test.ts`, "nothing reaches a patient before a translator and a clinician have both signed" and "only people an owner has listed can tick, explain or sign" |
| 2 | Any change ends both signatures | The same file, "any change takes the approval away, and the old words are never shown" and "a flag, a recording or an explanation that changes also ends the approval" |
| 3 | The link never shows the old text | The same tests; the clinic's journey in `tests/e2e/journey.spec.ts`, on a second phone |
| 4 | One person for both roles only by the owner's choice | "one person signs both only when an owner allows it, and the record says so"; the clinic's journey |
| 5 | A difference holds the sheet | "a lost do not or a changed number holds the sheet until it is fixed or explained by the translator" |
| 6 | Every line is ticked, by the one who signs | "another translator's ticks don't count for my signature"; "a tick or a signature given to an older page is refused" |
| 7 | Frozen, then scored once, misses first | `docs/METHOD.md` and `/method` |
| 8 | No check where we couldn't test one, and it says so | "a language without a machine check works with the clinic's own text, or with a recording alone"; "every language we offer goes from an empty page to an approved sheet" |
| 9 | Used again only to the letter | `tests/unit/sheet.test.ts`, "an approved sentence is used again only when it is the same to the letter"; the clinic's journey |
| 10 | Paper has its version and date, and only approved text prints. The day is the clinic's own | The clinic's journey; `tests/api/approval-day.test.ts` |
| 11 | A recording alone is enough | The journey "a language with only a recording" |
| 12 | Passing isn't proof, and the pages say so | `/`, `/method`, `/terms`; the home page journey |
| 13 | One workspace never sees another's data | `tests/api/isolation.test.ts`, every route |

## Limits

- No clinic has used it.
- The check missed 18 of 66 lost "do nots" in Chinese, 20 of 127 in Spanish and 13 of 108 in Portuguese. Real mistakes may be caught less often.
- That score belongs to the first version. A review then found that a lost or added "stop" got past. It now has its own rule: 28 of 28 wrong pairs held and 1 of 31 right ones stopped by mistake, on sentences we wrote ourselves.
- "Hold", "skip", "pause" and "come off" have a rule too: 21 of 21 wrong pairs held and 4 of 29 right ones stopped by mistake, again on our own sentences.
- A "no" somewhere else in the line used to stand in for a lost "do not", as in "Maneje si no se siente bien". A third rule now asks each instruction for its own, and reads "keep out of reach", "stay off", "refrain", "only" and "dont". On 93 sentences of our own that were put aside first, 45 of 46 wrong pairs held and 2 of 47 right ones stopped by mistake. Before it, 6 of 46 were held. One repair came after that run, and 36 more pairs test it: 17 of 17 wrong ones held, 1 of 19 right ones stopped.
- That rule holds more good lines: on the 1,370 professional translations 82 in Spanish (was 72), 82 in Portuguese (75) and 169 in Chinese (151).
- What still gets past: a forbidden action that the check doesn't know beside another "no" ("Acuéstese de lado, no hable"), a "no" after "que", two medicines that trade places when it doesn't know a name, "hold" with such a name, "cut out" and "give up", and "you do not need to fast" that becomes "do not fast".
- It notices numbers, units, times, dates, negations and "stop". Any other wrong word passes.
- The check exists for Spanish, Brazilian Portuguese and Simplified Chinese. For 22 other languages people do all of it.
- No native speaker has read the sample translations, the example on the home page, or the few words we show patients in Spanish, Portuguese and Chinese ("This sheet is being checked"). In other languages those words are in English.
- Your clinic decides who is qualified. We check no certificate.
- A signature here is a name, a time and an exact version. It is not a certified electronic signature.
- Days follow the clinic's time zone, from the browser at sign-up or an owner's choice. A clinic from before this has none saved and uses Eastern time until an owner chooses. The day of a signature or an approval is saved when it happens, so a later change of zone doesn't move it, and the paper and the screen agree. Approvals from before this keep the day they showed, which was the UTC day.
- Printed paper can't be pulled. It carries a code that opens today's version.
- A link works for two years after the last approval. It opens at most 600 times an hour for each sheet, and 120 pages a minute from one internet address, so a busy waiting room on one network could reach that.
- Word files come in as text. Pictures, tables and layout stay behind, and scanned pages can't be read.
- The law on machine translation is described from summaries. We couldn't confirm that a notice of June 2, 2026 leaves the language part untouched.
- The Docker image and compose file were written but have not been run.

## Before launch, for the owner

- [ ] A lawyer's review of `/privacy` and `/terms`, which are drafts, of 45 CFR 92.201 with the 2026 notice, and of what a signature here means.
- [ ] Native readers of Spanish, Portuguese and Chinese for `src/product/seed.ts`, `src/client/hero-lines.ts` and `src/app/s/[token]/page.tsx`.
- [ ] Trademark search for "Twiceread". It is a working name.
- [ ] `AUTH_SECRET`, `APP_URL`, `CONTACT_EMAIL`, `SMTP_URL`, `MAIL_FROM`, the Stripe keys, and two monthly prices in Stripe.
- [ ] Without `CONTACT_EMAIL` and `SMTP_URL`, contact messages wait in the outbox. Read them with `npm run outbox`.
- [ ] One clinic that runs the test at the end of `docs/METHOD.md`.
- [ ] A server with an encrypted disk and daily backups. A link on a poster must keep its address, so choose the domain first.

## Changed in the shared kit

`src/server` and `scripts` are unchanged. The kit's tests point at sheets and sentences, as its guide asks. The Files page lists recordings and hides Delete for those in use. `next.config.ts` sends each page title with the page (`htmlLimitedBots`).
