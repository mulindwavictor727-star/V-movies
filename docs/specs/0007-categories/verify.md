# Verify: categories · spec 0007 · updated 2026-12-26

_Steps derived from spec 0007 requirements and the scope Done when. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] Open `categories.html` with no param → first genre alphabetically is selected and its movies render → spec 0007
- [ ] Open `categories.html?genre=Comedy` (and lowercase `?genre=comedy`) → Comedy Cinema section lists its movies, tile marked selected → spec 0007
- [ ] A movie with multiple genres appears under each genre → spec 0007
- [ ] Open `categories.html?genre=UnknownGenre` (no such genre) → graceful empty state, no tile selected → spec 0007
- [ ] Click a genre chip on the homepage → lands on `categories.html?genre=X` with that collection shown → spec 0006 AC-2

## Commands

- [ ] `npm run lint` → clean → spec 0007
- [ ] `npm run format:check` → clean → spec 0007
- [ ] `npm run validate` → 0 errors → spec 0007

## Acceptance-criteria coverage

- Every genre lists its movies, multi genre under each → steps 2, 3
- Unknown genre graceful empty state → step 4
- Homepage chip link contract → step 5
- Missing param default → step 1 (assumed spec 0007)
