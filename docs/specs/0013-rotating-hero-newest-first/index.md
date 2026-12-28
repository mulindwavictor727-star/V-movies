# 0013. Rotating featured hero and newest first catalogue

**Date**: 2026-12-28
**Status**: In Progress

## Summary

The homepage hero stops being a single static pick. It now rotates hourly through the movies flagged `featured` in `movies.json`, swapping live at the top of each hour with a short fade, so a returning or lingering visitor always sees a fresh lead movie. The main catalogue grid on the homepage sorts newest first by `dateAdded`, matching the Recently Added row, while categories and search keep their current ordering. Curation stays a data edit; no schema change, no new dependency, no backend.

## Requirements

**User stories**:

- As a visitor, I want the featured hero to change over time so the site feels alive rather than static.
- As a visitor, I want the change to happen on a predictable hourly rhythm so I am not disoriented by random swaps.
- As a visitor, I want the newest movies first in the catalogue grid so fresh additions are easy to find.
- As the content maintainer, I want the rotation pool controlled by the `featured` flag in `movies.json` so promoting movies stays a data edit.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):

- **AC-1**: The hero rotation pool is every catalogue entry with `featured: true`, in file order. When no entry is flagged, the pool falls back to up to 8 entries ordered by `dateAdded` descending using the same rule as Recently Added (invalid or missing dates last, ties keep file order). An empty catalogue leaves the hero hidden exactly as spec 0006 defines.
- **AC-2**: The hero movie for any instant is `pool[floor(now / 3600000) mod pool.length]`, where `now` is milliseconds since epoch. The pick is deterministic: every visitor sees the same movie during the same clock hour, and the movie changes exactly at each hour boundary. A pool of exactly one movie renders a static hero with no timer.
- **AC-3**: While the homepage is open, a timer fires at the next hour boundary, recomputes the slot, and swaps the hero content in place. When the slot may have advanced while timers were throttled, the current slot is recomputed and the hero swaps immediately if it differs from the displayed movie. The resync listens for the `visibilitychange` event (document becoming visible), the window `focus` event, and `pageshow` with `persisted: true` (back forward cache restore). A swap only runs when the recomputed slot differs from the currently displayed slot, so rapid tab or focus changes cannot flicker the hero. At most one rotation timer is active at a time.
- **AC-4**: Each swap updates the existing hero DOM in place (title, description, meta, poster image, Watch and More Details hrefs) rather than replacing `#hero-section` or its interactive children, so keyboard focus and link targets survive the swap. Replacing the poster `<img>` element itself is acceptable. The swap animates by toggling the `homepage-hero--transitioning` class, which transitions `opacity` over the stage and details blocks for 350 milliseconds; `visibility` is never transitioned so content stays reachable to screen readers mid fade, and under `prefers-reduced-motion: reduce` the class is never added so the swap is instant. The reduced motion preference is evaluated once at page load and cached.
- **AC-5**: The homepage catalogue grid renders movies sorted by `dateAdded` descending, with entries carrying a missing or unparseable `dateAdded` after all valid dates and file order preserved among equals and invalids. This is the identical ordering rule the Recently Added row already uses. Only the homepage grid changes; category pages, search results, and movie page related rows keep their existing order.
- **AC-6**: The Recently Added row continues to render the 8 newest movies first; this feature does not regress it.
- **AC-7**: On catalogue load failure or an empty catalogue, the hero stays hidden, the existing error or empty message shows in the grid, no rotation timer is scheduled, and no section renders partial content.
- **AC-8**: All hero interactive elements remain keyboard reachable with visible focus across swaps; poster alt text keeps the `<title> poster` convention; no carousel controls (arrows, dots, or position indicators) are added; the hero eyebrow and section headings are unchanged.
- **AC-9**: The hero details placement media query subscription used by `placeHeroDetails` is registered once per page load, not once per swap. The placement code splits into a once per load path that positions the details block and subscribes to the media query, and a swap path that repositions without subscribing, so hourly rotation cannot accumulate listeners.

## Decision

**Chosen option**: Option 1: Clock aligned deterministic rotation over the featured pool

The hero pool comes from a new `getFeaturedRotation()` accessor in `js/data/movies.js` (featured flagged entries in file order, falling back to the 8 newest by `dateAdded` when nothing is flagged). The homepage computes the current slot as `floor(now / 3600000) mod pool.length`, schedules one `setTimeout` for the next hour boundary, and reuses the existing `renderHero` to repaint in place inside a fade that `prefers-reduced-motion` disables. The catalogue grid switches from `getAll()` to a new `getSortedByDateAdded()` accessor that shares the Recently Added comparator.

**Implementation skills**: `vanilla-web` (`baalimago/skills`, `.agents/skills/vanilla-web/`) · `wcag-accessibility` (`mrKanoh/wcag-accessibility-skill`, `.agents/skills/wcag-accessibility/`)

## Feature design

**Data model sketch**:

No schema change. `movies.json` entries keep the spec 0003 shape; `featured`, `dateAdded`, `slug`, `title`, `poster`, `description`, `year`, and `genres` are read exactly as today.

**State transitions**: none persisted. Per page load the hero holds one derived state: the rotation pool (fixed once the catalogue resolves) and the index of the movie currently displayed. Time, not user action, drives transitions: slot index increments by one at each hour boundary, wrapping modulo pool length.

**API surface**:

Client side only; no HTTP endpoints. Changes to `js/data/movies.js`, the only module that touches the JSON:

| Function               | Signature                 | Returns                                                                                                                                      | Notes                                                                          |
| ---------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `getFeaturedRotation`  | `() => Promise<object[]>` | featured flagged entries in file order; when none flagged, up to 8 entries by the Recently Added ordering; empty when the catalogue is empty | hero pool source; internal helper shares the dateAdded comparator              |
| `getSortedByDateAdded` | `() => Promise<object[]>` | every entry sorted `dateAdded` descending, invalid dates last, ties keep file order                                                          | homepage grid source; `getRecentlyAdded(limit)` refactors to slice this result |

New pure helpers in `js/homepage.js` (JSDoc documented):

| Function          | Signature                                     | Returns                                         | Notes                                      |
| ----------------- | --------------------------------------------- | ----------------------------------------------- | ------------------------------------------ |
| `heroSlotAt`      | `(nowMs: number, poolSize: number) => number` | `floor(nowMs / 3600000) mod poolSize`           | pure slot math; returns 0 for poolSize < 1 |
| `msUntilNextHour` | `(nowMs: number) => number`                   | milliseconds until the next clock hour boundary | drives the swap timer                      |

Existing exports reused unchanged: `getFeatured` is superseded on the homepage by the pool but stays exported for compatibility; `renderHero(movie)` in `js/homepage.js` already repaints every hero field in place and is the swap target.

**Presentation contract**: the hero gains one CSS hook, the `homepage-hero--transitioning` class on `#hero-section`, which transitions `opacity` over the stage and details blocks for 350 milliseconds. The class is only added when the cached reduced motion check allows motion. No new markup, no carousel chrome.

**Value sourcing**:

| Action                 | Value produced / displayed                      | Source                                                                                   |
| ---------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Pick hero movie        | movie entry for current slot                    | `getFeaturedRotation()` pool indexed by `heroSlotAt(Date.now(), pool.length)`            |
| Schedule next swap     | delay in ms                                     | `msUntilNextHour(Date.now())`, recomputed after each fire and on visibility return       |
| Render hero fields     | poster, title, year, genres, description, hrefs | movie entry fields, same as spec 0006                                                    |
| Render catalogue grid  | ordered movie cards                             | `getSortedByDateAdded()` over `movies.json`                                              |
| Choose fade vs instant | transition enabled flag                         | `matchMedia('(prefers-reduced-motion: reduce)')`, evaluated once at page load and cached |
| Recently Added row     | up to 8 newest cards                            | `getRecentlyAdded(8)`, unchanged                                                         |

**Key invariants**:

- Every catalogue read goes through `js/data/movies.js`; no page module fetches `movies.json` directly.
- The slot formula is the only time input; there is no randomisation, no per visitor seed, and no persisted state, so the same instant always yields the same hero movie.
- `placeHeroDetails` subscribes to its media query once per page load; swaps never add listeners.
- A swap never replaces `#hero-section` or its interactive children; it mutates text, hrefs, and the poster image only (the poster `<img>` element itself may be replaced).
- A swap only executes when the recomputed slot differs from the displayed slot; redundant triggers are no-ops.
- Pool membership is fixed for the page load; newly added movies enter rotation on the next visit, consistent with the catalogue being fetched once. Pool size changes between visits shift which movie a given clock hour maps to; this is inherent to the stateless slot formula and accepted.
- Ordering rule for "newest" is defined once (the shared dateAdded comparator) and used by the hero fallback, Recently Added, and the catalogue grid.

**Security model**:

Public read only surface, unchanged. No user input is accepted; the rotation is derived from catalogue data and the clock. No compliance scope applies.

**Configuration required**:

None. No new environment variables, credentials, dependencies, or build steps.

**Critical test scenarios** (each maps to an acceptance criterion in ## Requirements):

- Happy path: catalogue with 8 featured movies renders hero slot 0 on load, schedules a swap at the next hour boundary, and after the boundary shows `pool[(slot + 1) mod 8]` with a fade; verifies **AC-1**, **AC-2**, **AC-3**, **AC-4**
- Ordering: homepage grid renders movies newest first with invalid dates last; categories and search output unchanged; verifies **AC-5**, **AC-6**
- Failure case: `movies.json` fetch fails or returns empty; hero hidden, error or empty message shown, no timer scheduled; verifies **AC-7**
- Edge case: catalogue with zero or one featured movie (fallback pool of up to 8, or static hero); verifies **AC-1**, **AC-2**
- Accessibility: keyboard focus survives an hourly swap, visible focus and alt text intact, reduced motion produces an instant swap, no carousel controls present; verifies **AC-4**, **AC-8**
- Timer throttle: tab hidden past an hour boundary then refocused swaps to the correct current slot; verifies **AC-3**

## Build plan

Build approach: Tracer Bullet. The whole pipe (data accessor → slot math → in place hero swap → sorted grid) is proven thin first, then each strand thickens.

1. Add `getFeaturedRotation()` and `getSortedByDateAdded()` to `js/data/movies.js`, extracting the shared dateAdded comparator and refactoring `getRecentlyAdded` to slice it, satisfying **AC-1**, **AC-5**, **AC-6**
2. Add `heroSlotAt` and `msUntilNextHour` pure helpers plus the rotation driver in `js/homepage.js`: initial pick, hourly `setTimeout`, `visibilitychange`/`focus`/`pageshow` resync guarded by a slot difference check, in place `renderHero` swap inside the `homepage-hero--transitioning` fade with the cached reduced motion bypass, and split `placeHeroDetails` into a once per load subscribe path and a swap path that adds no listener, satisfying **AC-2**, **AC-3**, **AC-4**, **AC-7**, **AC-9**
3. Add the fading state styles to the hero CSS honoring `prefers-reduced-motion`, satisfying **AC-4**
4. Switch the catalogue grid in `js/app.js` from `getAll()` to `getSortedByDateAdded()`, satisfying **AC-5**
5. Lint, format check, catalogue validation, and a browser pass covering load, an hour boundary simulation, reduced motion, keyboard focus through a swap, and the empty and error states, satisfying **AC-7**, **AC-8**

## Consequences

**Positive**:

- The homepage reads as a living site: the lead movie refreshes on an hourly rhythm without any editor action, and the grid always leads with the newest releases.
- Curation stays entirely in `movies.json`; adding a featured movie automatically widens the rotation, and the fallback keeps the hero alive even if no movie is flagged.
- The deterministic slot needs no randomness, no storage, and no server; it degrades gracefully to a static hero when the pool has one movie.
- One shared dateAdded comparator removes the risk of the grid and the Recently Added row disagreeing about what "newest" means.

**Negative / tradeoffs**:

- A swap can land while a visitor is mid read or mid click on the hero; links update atomically and focus survives, but the visual change can still distract. Accepted for the ambient freshness goal.
- Viewers in different timezones can see different hero movies at the same moment; inherent to clock aligned rotation and judged acceptable.
- The rotation pool is a snapshot per page load; a movie added mid session enters rotation only on the next visit. Consistent with the fetch once catalogue model.
- Hourly timer plus visibility resync adds a small amount of timing code that must be kept correct under browser timer throttling.
- A swap can briefly show the poster fallback while the new image loads, and a heavily throttled timer can fire a few seconds late; both are bounded browser realities accepted for a static site.
- Loading within milliseconds of an hour boundary can show a movie for a very short time before the next slot; inherent to clock aligned rotation and accepted over a special case threshold.

**Neutral**:

- `getFeatured` remains exported though the homepage no longer calls it; removing it is a separate cleanup decision.
- Two new documented exports join the `js/data/movies.js` public API surface.

## Follow-up

- [ ] Local branch `feat/older-mobile-browser-support` is 20 commits behind `origin/main`; pull or rebase before `/develop` builds on this spec.
- [ ] Consider a `/scope` enrollment row for this feature so the spec link and lifecycle are tracked; currently it is a standalone spec with no scope row.
- [ ] `getFeatured` is now unused by the homepage; decide later whether to keep it for future surfaces or remove it.

## Rationale

Reasoning, options considered, and sources: see [rationale.md](rationale.md).
