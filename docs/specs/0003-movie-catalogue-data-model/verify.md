# Verify: Movie catalogue data model · spec 0003 · updated 2026-12-25

_Steps derived from spec 0003 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## Commands

- [x] `npm run validate` against the empty `data/movies.json` (`[]`) exits 0 → AC-2
- [x] `node scripts/validate-movies.mjs <fixture>` where the fixture holds one entry satisfying every rule and its poster file exists under `assets/images/posters/` exits 0 → AC-3
- [x] Same script against a fixture with a missing required field, a wrong type, an unknown field, a non kebab slug, a duplicate slug, a duplicate `youtubeId`, an out of list genre, a bad `translation`, an out of range `year`, a malformed `youtubeId`, a `poster` that does not match `assets/images/posters/<slug>.<ext>`, a missing poster file, and a future `dateAdded` exits 1 and lists every violation grouped by slug or `#<index>` → AC-4, AC-5, AC-6, AC-7, AC-9
- [x] A fixture valid entry plus an unreferenced file in `assets/images/posters/` prints a `WARNING:` and still exits 0 → AC-7, AC-9
- [x] `git add` a deliberately invalid `data/movies.json` (or a file under `assets/images/posters/`) and commit: lint-staged runs the validator and the commit is blocked → AC-8

## Value sourcing

- [x] Fixture whose `poster` filename differs from its `slug` → poster path error (path is derived from the entry's own slug) → spec value sourcing row 2
- [x] Delete the poster file a fixture entry references → existence error; restore it → passes (existence is a real filesystem lookup at repo root) → row 3
- [x] Add an unreferenced file to `assets/images/posters/` → orphan warning appears; remove it → warning disappears (directory listing minus referenced `poster` values) → row 4
- [x] Fixture `dateAdded` set to tomorrow (UTC) → future date error; set to today → passes (compared against the UTC date) → row 5

## Acceptance-criteria coverage

- AC-1 covered by the spec's data model table itself (review) · AC-2 by command step 1 · AC-3 by command step 2 · AC-4, AC-5, AC-6, AC-7, AC-9 by command steps 3 and 4 · AC-8 by command step 5
