# Verify: Design system & UI foundation · spec 0004 · updated 2026-12-25

_Steps derived from spec 0004 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] Open `preview.html`: nav, buttons (primary, secondary, ghost, disabled), chips, search field, footer, and movie cards all render styled → AC-4
- [ ] Tab through every interactive element: each stop shows the 2px champagne gold focus ring with 2px offset → AC-5
- [ ] Movie cards with missing posters show the title placeholder tile and the grid keeps its rhythm → AC-6
- [ ] Emulate `prefers-reduced-motion: reduce`: transitions and the poster scale are disabled → AC-7
- [ ] Disable JavaScript and reload: components stay styled and the search form still submits to `search.html?q=...` → AC-9
- [ ] DevTools network panel: fonts load only from `/assets/fonts/*.woff2`; no `fonts.googleapis.com` or `fonts.gstatic.com` requests → AC-3
- [ ] Check 390px, 768px, and 1280px widths: card grid runs 2, 3, and 4 columns (5 at 1280px container) and the nav stays usable at 390px → AC-8
- [ ] Confirm `assets/stitch_v_movies_platform_mockups/design.md` documents color tokens, type scale, spacing, radii, motion, breakpoints, and the markup contract for every shipped component → AC-1

## Commands

- [ ] `npm run lint` → exits clean → AC-9
- [ ] `npm run format:check` → all files pass → AC-9

## Acceptance-criteria coverage

- AC-1 covered by step 8 · AC-2 covered by commands plus visual check of tokens in `css/style.css` · AC-3 covered by the network step · AC-4 covered by step 1 · AC-5 covered by steps 2 and the contrast pairs documented in `design.md` · AC-6 covered by step 3 · AC-7 covered by step 4 · AC-8 covered by step 7 · AC-9 covered by steps 1, 5, and the commands
