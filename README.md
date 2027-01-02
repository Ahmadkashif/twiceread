# Twiceread

For clinics that give out handouts in more than one language. Twiceread puts your English and your translation side by side and holds a line where a number, a unit or a "do not" differs. Patients can open a sheet only after a qualified translator and a clinician have signed that exact version.

It makes no translation and gives no medical advice. Passing the check doesn't mean that a translation is right.

## Run it

Needs Node 24.

```sh
npm ci
npm run build && npm start   # http://127.0.0.1:5212
```

Or `docker compose up --build`. For work on the code: `npm run dev`. The database makes itself on the first start.

- **Sample:** press "Open a sample clinic" on the home page, or run `npm run seed` for a sample account. A made-up clinic with five sheets at different stages.
- **Settings:** copy `.env.example` to `.env`. Without keys it still works: no payments, and emails go to an outbox that `npm run outbox` prints.
- **Health check:** `/api/health`.
- **Backup:** `npm run backup` copies the database and files while the server runs. To restore, stop the server, put the copy in `DATA_DIR` and start it.

## Test it

```sh
npm run typecheck
npm test                              # engine, API and isolation tests
PW_CHANNEL=chrome npm run test:e2e    # whole journeys on laptop and phone, with axe
```

## What is measured, and what isn't

The check was frozen, then run once on 1,370 professional translations for each language that it had not seen. We took one "do not" out of a translation and counted how often the line was held:

| A lost "do not" | Twiceread | Comparing digits only |
|---|---|---|
| Chinese | **48 of 66 (73%)** | 4 |
| Spanish | **107 of 127 (84%)** | 1 |
| Portuguese | **95 of 108 (88%)** | 2 |

So more than 1 in 4 got past in Chinese, about 1 in 6 in Spanish and about 1 in 8 in Portuguese. Real mistakes may be caught less often, because the planted ones use many of the words that the check knows. On changed numbers, comparing digits does as well or slightly better. That is why the translator has to tick every line.

A review after that test found that a lost or added "stop" got past, as in "Do not stop taking it". It has its own rule now. On 59 new pairs that we wrote ourselves and put aside, it held all 28 wrong ones and stopped 1 of 31 right ones. "Hold", "skip", "pause" and "come off" followed in the same way: on 50 more pairs of our own, all 21 wrong ones were held and 4 of 29 right ones stopped. A "no" elsewhere in the line could also stand in for the lost one, as in "Maneje si no se siente bien" for "Do not drive if you feel unwell". A third rule looks at each instruction by itself: on 93 more pairs of our own, 45 of 46 wrong ones were held and 2 of 47 right ones stopped. It also stops a few more good lines. Two medicines that trade places still get past when the check doesn't know a name. The table above is the first version's score.

**No clinic has used Twiceread.** `docs/METHOD.md` has the whole test, its limits and the first real test to run.

## How it is built

- `src/engine/` has the check, the marks, the sheet format, the sentences used again and the rule for "approved". Plain TypeScript with no web or database code.
- `src/product/` joins it to the database: sheets, languages, ticks, signatures, versions, recordings and the sample.
- `src/server/` is the shared kit for accounts, workspaces, files, share links and plans.

See `STATUS.md` for what is proven and what is missing, `DATA_LICENSES.md` for sources, `docs/PRODUCT.md`, `docs/MARKET.md`, `docs/METHOD.md` and `brand/BRAND.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
