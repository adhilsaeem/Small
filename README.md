# Cheriya Amal

A small-deeds habit app for Shafi'i Muslims in Kerala. It watches an ordinary week, then suggests the one smallest deed that fits it, and grows it slowly. Malayalam and English. Everything stays on the phone; there is no server.

**Trial:** https://adhilsaeem.github.io/Small/

For testers: open the link on your phone and choose "Add to Home screen". Use it for three weeks. Nobody else can see what you enter, so please send your feedback directly. The religious content has not been reviewed by a scholar yet.

Every push to `main` runs the tests and then updates the trial.

| Command | What it does |
|---|---|
| `npm run dev` | Run locally, with unreviewed content labelled |
| `npm test` | Rules, content, translations and prayer times |
| `npm run build:preview` | Trial build in `dist-preview`, with unreviewed content labelled |
| `npm run e2e` | Browser walk-through of the trial build (needs Playwright with Chromium) |
| `npm run review-sheet` | Writes `review-sheet.html` for the scholar and proofreader |
| `npm run build` | Public build in `dist`. **Fails until the content is approved** |

## Approving content
In `src/content/deeds.json` and `src/content/notices.json`, change an entry only after a scholar has approved that exact text:

    "status": "approved", "reviewer": "Name", "reviewedOn": "2027-01-31"

If the text changes later, set it back to `draft`. Unapproved entries are removed from the public build.

## Where the rules live
- `src/engine/suggest.ts`: which deed is suggested, and why
- `src/engine/progress.ts`: when a deed grows (12 of 14 days) or shrinks (under 5 of 14)
- `src/lib/prayerTimes.ts`: fitted to the Kerala calendar prepared by Dr. Mustafa Darimi Karippur, as digitised in [KERALA-AZAN-DATA](https://its-me-nishmal.github.io/KERALA-AZAN-DATA/)
