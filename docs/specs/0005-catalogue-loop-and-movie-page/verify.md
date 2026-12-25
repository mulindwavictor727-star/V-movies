# Verify: Catalogue loop & movie page · spec 0005 · updated 2026-12-25

_Steps derived from spec 0005 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] Open `http://localhost:3000/` → Catalogue section shows one card with poster, title "8 Heads in a Duffel Bag", and meta line → AC-2
- [ ] Click the card → `movie.html?slug=8-heads-in-a-duffel-bag` renders h1 title, poster, meta `1997 · Comedy · English · Translated`, description, and `document.title` = `8 Heads in a Duffel Bag | V Movies` → AC-3
- [ ] DevTools network panel: no youtube.com request fires on page load → AC-4
- [ ] Click the play control → `youtube-nocookie.com` embed loads and plays → AC-5
- [ ] Block `https://www.youtube.com/iframe_api` in devtools, click play → fallback panel shows "This video can't be played here." with "Watch on YouTube" (href `https://www.youtube.com/watch?v=htgQ17zgEtw`) and "Back to the catalogue"; focus moves to the panel → AC-5
- [ ] `movie.html?slug=bogus` and `movie.html` (no slug) → "Movie not found" heading plus back link, no blank page → AC-7
- [ ] Block `data/movies.json` request → both `index.html` and `movie.html` show "The catalogue could not be loaded. Please try again later." → AC-8
- [ ] Temporarily set `movies.json` to `[]` → index shows "No movies in the catalogue yet." → AC-8
- [ ] Disable JavaScript → both pages show the noscript message → AC-10
- [ ] Related movies: absent with the single seed entry; temporarily add a second entry sharing the Comedy genre → section appears with up to 6 cards in array order → AC-6

## Commands

- [ ] `npm run validate` → `1 entry, 0 errors, 0 warnings`, exit 0 → AC-1
- [ ] `npm run lint` → no errors → AC-9
- [ ] `npm run format:check` → all files pass → AC-9

## Acceptance-criteria coverage

- AC-1 … `npm run validate` step · AC-2 … card render step · AC-3 … details render step · AC-4 … no YouTube request step · AC-5 … play and fallback steps · AC-6 … related movies step · AC-7 … not-found step · AC-8 … load error and empty steps · AC-9 … lint and format steps · AC-10 … noscript step
