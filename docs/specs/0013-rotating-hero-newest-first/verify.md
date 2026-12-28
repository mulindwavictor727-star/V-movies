# Verify: rotating hero and newest first catalogue · spec 0013 · updated 2026-12-28

_Steps derived from spec 0013 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] Open `index.html` → hero shows the movie at `pool[floor(Date.now()/3600000) mod pool.length]` where pool is the 8 `featured: true` entries in file order; hero eyebrow reads `Featured Selection · <year>` → AC-1, AC-2
- [ ] Compare hero slot in devtools console: `const { heroSlotAt } = await import('./js/homepage.js'); heroSlotAt(Date.now(), 8)` matches the displayed movie's position in the featured file order pool → AC-2
- [ ] Simulate the hour boundary (devtools console: temporarily call the resync path, or wait for a boundary) → hero swaps to the next pool entry in place with a 350ms fade; `homepage-hero--transitioning` appears on `#hero-section` then is removed → AC-3, AC-4
- [ ] With `prefers-reduced-motion: reduce` emulated → swap is instant and the transitioning class is never added → AC-4
- [ ] Tab to Watch Now / More Details, trigger a swap → focus stays on the same link and `href` updates to the new movie → AC-4, AC-8
- [ ] Check hero has no arrows, dots, or position indicators; poster alt text follows `<title> poster` → AC-8
- [ ] Catalogue grid renders newest `dateAdded` first, invalid or missing dates last, file order preserved among ties; Recently Added row still shows the same 8 newest; category and search pages unchanged → AC-5, AC-6
- [ ] Block `data/movies.json` in devtools (or serve an empty array) → hero stays hidden, grid shows the error or empty message, no rotation timer → AC-7
- [ ] Resize across 768px → hero details block moves between overlay and below stage correctly after a swap (media query subscribed once) → AC-9

## Commands

- [ ] `npm run lint` → no errors → AC-1 to AC-9
- [ ] `npm run format:check` → all files pass Prettier → AC-1 to AC-9
- [ ] `node scripts/validate-movies.mjs` → 0 errors → AC-1

## Acceptance-criteria coverage

- AC-1 covered by steps 1, 2 and the validate command · AC-2 by steps 1, 2 · AC-3 by step 3 · AC-4 by steps 3, 4, 5 · AC-5, AC-6 by step 7 · AC-7 by step 8 · AC-8 by steps 5, 6 · AC-9 by step 9
