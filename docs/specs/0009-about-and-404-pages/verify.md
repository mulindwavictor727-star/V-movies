# Verify: About & 404 pages · spec 0009 · updated 2026-12-26

_The engineer chose to save these steps when `/develop` finished the build. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] Visit `/about.html` → heading "About V Movies", lede "One for all of us.", sections "What V Movies Is", "Why It Exists", "What to Expect" with a four item list, and "Browse the Catalogue" + "Search Movies" actions → AC-1
- [ ] On `about.html`, the About nav link shows the active underline and `aria-current="page"`; on every other page the About link navigates to `about.html` → AC-3
- [ ] Visit `/404.html` directly → large 404 mark (hidden from assistive tech), "Page Not Found" heading, message, tagline, "Back to V Movies" and "Browse Genres" buttons → AC-2
- [ ] Visit an unknown URL such as `/no-such-page` → 404 status; on Vercel the styled `404.html` renders (local `serve` shows its own generic 404 body with the same status) → AC-2
- [ ] Visit `movie.html?slug=bogus` → in page "Movie not found" state with back link, distinct from `404.html` per spec 0005 → AC-2
- [ ] Tab through `about.html` and `404.html` → skip link, nav links including About, and buttons all reachable with a visible gold focus ring → AC-1, AC-2
- [ ] Narrow the viewport below 480px → prose stays within measure, action buttons wrap without overflow → AC-1, AC-2

## Commands

- [ ] `npm run lint` → no errors → AC-1 to AC-3
- [ ] `npm run format:check` → all files clean → AC-1 to AC-3
- [ ] `npm run validate` → catalogue validates (unrelated to this feature but part of the gate) → AC-1 to AC-3

## Acceptance-criteria coverage

- AC-1 … About content and actions step, keyboard step, responsive step · AC-2 … 404 direct, unknown URL, and bad slug steps · AC-3 … nav link step
