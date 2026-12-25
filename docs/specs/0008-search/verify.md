# Verify: search · spec 0008 · updated 2026-12-26

_Steps derived from spec 0008 requirements and the scope Done when. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] Open `search.html?q=dune` (or any real title fragment) → matching movie cards render, each linking to `movie.html?slug=...` → spec 0008 AC-1
- [ ] Query matching: case and diacritics fold (`?q=AMELIE` finds Amélie); multi word queries require every term; `?q=%5Ba-z%5D%2B` treats the pattern as literal text → spec 0008 AC-2
- [ ] Ranking: a title match outranks a genre only match outranks a language only match; ties keep catalogue order → spec 0008 AC-3
- [ ] Type in the field → results and `?q=` update live without reload; press Enter/Search → same state; disable JavaScript and submit the form → lands on `search.html?q=...` → spec 0008 AC-4
- [ ] Open `search.html` with no `?q=` or `?q=%20%20` → prompt state with genre chips, never the full catalogue → spec 0008 AC-5
- [ ] `?q=zzzznothing` → message naming the query, clear action, and a genres link → spec 0008 AC-6
- [ ] Count line shows "N results" for the current query; results region is `aria-live="polite"` → spec 0008 AC-7
- [ ] Clear control → input emptied, `?q=` removed, prompt state restored → spec 0008 AC-8
- [ ] Simulate catalogue load failure (block `data/movies.json`) → standard error message, no crash → spec 0008 AC-9
- [ ] `index.html` shows a dedicated search section between hero and genre chips; its form posts GET to `search.html` and works without JS → spec 0008 AC-10

## Commands

- [ ] `npm run lint` → clean → spec 0008
- [ ] `npm run format:check` → clean → spec 0008
- [ ] `npm run validate` → 0 errors → spec 0008

## Acceptance-criteria coverage

- Matching rules, tiers, blank query → steps 2, 3, 5
- Live filtering, URL sync, no JS fallback → step 4
- Prompt, no matches, count, live region, clear → steps 5 to 8
- Error state → step 9
- Homepage entry point → step 10
