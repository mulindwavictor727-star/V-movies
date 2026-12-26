# Verify: Responsive & performance pass · no governing spec · updated 2026-12-26

_Steps derived from the scope Done when: all pages pass a device spot check
and Lighthouse style performance is acceptable on the heaviest page._

## UI / manual

- [ ] Open `/` at 390px and 1366px, scroll every section → no horizontal
      scroll, particle field visible behind content but never blocking it,
      hero poster sharp → scope Done when
- [ ] Open `/movie/<slug>/` → poster facade with play button above the fold,
      click play → YouTube embed loads or fallback panel appears → AC: graceful
      handling on heaviest interactive page
- [ ] Throttle CPU 4x in devtools, reload `/` → page stays usable, cards and
      sections render → minimal JavaScript check
- [ ] Resize `/` across 360px, 768px, 1280px → grids step 2/3/4/5 columns,
      hero switches 4:3 to 21:9 without layout jump → breakpoint check

## Commands

- [ ] `npm run lint` → clean → repo gate
- [ ] `npm run validate` → 0 errors → repo gate
- [ ] `npm test` → all tests pass → repo gate
- [ ] CDP probe (headless Chrome): `/` shows canvas mounted, ~60fps,
      total resources under ~200KB, no long task over ~250ms after load →
      performance gate

## Acceptance-criteria coverage

- Device spot check → steps 1, 4
- Lighthouse style performance on heaviest page → step 5 (CDP proxy; run real
  Lighthouse when npm registry access is available)
- Lazy posters and players → steps 2, 5
- Minimal JavaScript → steps 3, 5
- Graceful missing fields → covered by movie-card fallback tile and generator
  optional poster path (specs 0003, 0005, 0010)
