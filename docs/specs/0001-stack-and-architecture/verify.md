# Verify: Stack & architecture · spec 0001 · updated 2026-12-25

_This decision spec has no numbered acceptance criteria; steps derive from its "Done when": an architecture spec records the decisions and the empty scaffold boots locally and passes build._

## UI / manual

- [x] `npm run dev` → server starts on http://localhost:3000 → scaffold boots
- [x] Open `http://localhost:3000/` → page renders the V Movies heading → pages serve over HTTP
- [x] Open `http://localhost:3000/movie.html?slug=anything` → page loads with no console errors → slug template wiring is safe
- [x] Open `http://localhost:3000/data/movies.json` → returns `[]` → catalogue fetchable
- [x] Confirm there is no `build` script and no framework dependency in `package.json` → zero build stack holds

## Commands

- [x] `npm install` → installs `serve` cleanly → dependency resolves
- [x] `npm run dev` → serves `index.html` and `data/movies.json` → done when scaffold boots locally
- [x] `git log` → shows "Initial scaffold: zero build static site structure" → history starts clean
- [x] `git status` → clean working tree → scaffold committed

## Acceptance-criteria coverage

- Spec records the stack decisions → covered by reading `docs/specs/0001-stack-and-architecture/index.md` (Proposed stack table)
- Empty scaffold boots locally → covered by the `npm run dev` + page load steps
- Passes build → no build exists by design; covered by zero build check in package.json
