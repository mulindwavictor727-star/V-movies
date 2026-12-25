# Verify: Homepage · spec 0006 · updated 2026-12-25

_Steps derived from spec 0006 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] Open `http://localhost:3000/` → hero shows the first `featured: true` entry ("8 Heads in a Duffel Bag"); temporarily add a second `featured: true` entry earlier in `movies.json` → hero switches to it; remove all `featured` flags → hero falls back to newest `dateAdded` → AC-1
- [ ] Hero shows poster (or the text tile fallback when the poster 404s), title, year, genres meta capped at 3 names plus "+N more", and Watch Now / More Details links to `movie.html?slug=<encoded slug>` → AC-1
- [ ] Genre chips: one per unique genre deduplicated case insensitively and sorted, each linking `categories.html?genre=<encoded>`; section hidden when the catalogue has no genres → AC-2, AC-7
- [ ] Trending Now shows up to 8 `trending: true` movies in file order; hidden when none are flagged → AC-3, AC-7
- [ ] Recently Added sorts `dateAdded` descending with unparseable dates last; hidden when the catalogue is empty → AC-4, AC-7
- [ ] Catalogue grid still renders every movie below the new sections, in file order → AC-5
- [ ] Section order top to bottom: hero, Genres, Trending Now, Recently Added, Catalogue; each section has an `h2` → AC-6
- [ ] Tab through the page → hero buttons, genre chips, and row cards are reachable with a visible focus ring; the card rows scroll with the keyboard → AC-9
- [ ] Temporarily set `movies.json` to `[]` → all homepage sections stay hidden and the grid shows "No movies in the catalogue yet." → AC-7, AC-8
- [ ] Block the `data/movies.json` request → the grid's load error message shows and no homepage section renders partial content → AC-8

## Commands

- [ ] `npm run lint` → no errors → AC-6, AC-9
- [ ] `npm run format:check` → all files pass → AC-6, AC-9
- [ ] `npm run validate` → `1 entry, 0 errors, 0 warnings`, exit 0 → AC-1

## Acceptance-criteria coverage

- AC-1 … hero selection and content steps · AC-2 … genre chips step · AC-3 … trending row step · AC-4 … recently added step · AC-5 … catalogue grid step · AC-6 … section order step plus lint/format · AC-7 … hidden section steps · AC-8 … empty and load error steps · AC-9 … keyboard and focus step
