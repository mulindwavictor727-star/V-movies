# 0013 rationale: rotating featured hero and newest first catalogue

## Context

The homepage hero shipped in spec 0006 as a single editorial pick: the first `featured: true` entry in file order, with a `dateAdded` fallback when nothing is flagged. It never changes during a visit or between visits until an editor edits `movies.json`. The catalogue grid below renders in raw file order, so newly added films land wherever the editor appended them.

The product goal is a site that feels alive: the lead movie should refresh on a slow ambient rhythm, and the catalogue should lead with fresh additions. The constraints are the project's own rules: vanilla JS with no framework and no build step, data read once through `js/data/movies.js`, pure functions by default, WCAG AA accessibility, and older mobile browser support (no `flatMap`, legacy `MediaQueryList` fallbacks already in `js/dom.js`).

Evidence from the live catalogue at spec time: 37 movies, 8 flagged `featured`, 11 flagged `trending`, and every entry carries a parseable `dateAdded`. The featured pool is therefore large enough to make hourly rotation meaningful, and the fallback paths are exercised only when curation lapses.

## Options considered

### Option 1: Clock aligned deterministic rotation over the featured pool

A pure function of time picks the hero: `floor(now / 3600000) mod pool.length` over the `featured` flagged entries (falling back to the 8 newest by `dateAdded` when none are flagged). One `setTimeout` fires at the next hour boundary for the live swap, with a visibility resync for throttled timers. The grid sorts by the shared `dateAdded` comparator.

**Pros**:

- Deterministic and stateless: same instant, same movie, for every visitor; nothing to persist or seed.
- No drift: the pick is recomputed from the clock, so a throttled or missed timer self corrects on the next check.
- Curation stays a `movies.json` edit; the pool widens automatically as movies are flagged.
- Reuses the existing `renderHero` in place update path and the Recently Added comparator; minimal new surface.

**Cons**:

- Hour aligned swaps are coarse; a visitor who arrives at :59 sees a movie for one minute.
- Two pieces of timing code (boundary timer plus visibility resync) must stay correct under browser throttling.

### Option 2: Per session interval rotation

A `setInterval(3600000)` starts when the page loads and advances the hero every 60 minutes of visit time, picking movies round robin from the same pool.

**Pros**:

- Simple mental model: the hero changes one hour after you arrived.
- No clock math; the interval owns the cadence.

**Cons**:

- Every visitor sees a different movie at the same clock time, which weakens the "shared premiere" feel of a featured slot.
- Interval drift and throttling mean the swap time wanders; a hidden tab can delay it arbitrarily, requiring the same resync logic anyway.
- A visitor who leaves and returns quickly can see the same movie again, which feels less curated than a clock slot.

### Option 3: Static hero with manual carousel controls

Keep one featured pick and add previous/next arrows or dot indicators so visitors control the rotation themselves.

**Pros**:

- Full visitor control; no surprise content changes.
- Familiar carousel pattern.

**Cons**:

- Adds interactive chrome to a cinematic hero and new keyboard interaction surface to get right.
- Does nothing for the stated goal: the site still looks static to anyone who does not click.
- Auto rotation was explicitly chosen over manual controls in the design conversation.

## Rationale

Option 1 wins because the feature's purpose is ambient freshness, not visitor control. The clock aligned slot gives a shared, predictable rhythm (everyone sees the same lead movie during the same hour) while remaining completely stateless: the hero index is derived, never stored, so there is no seed, no localStorage, and no server. It also composes cleanly with what already exists: `renderHero` already repaints every field in place, the Recently Added comparator already defines "newest", and the `featured` flag already defines the pool. The main cost is the timing code, which is bounded: one timeout aligned to the hour boundary plus a recompute on visibility return.

The grid ordering decision is deliberately narrow. Sorting by the identical `dateAdded` rule as Recently Added gives the homepage one consistent definition of "newest" and touches only `js/app.js`; categories and search keep their ordering because genre pages are curated browsing and search is relevance ranked, where recency would actively fight the ranking.

## Evidence

Catalogue snapshot at spec time (`data/movies.json`): 37 entries; `featured: true` on 8 (`8-heads-in-a-duffel-bag`, `matilda-1996`, `prisoner-of-war-2025`, `vanguard-2020`, `belly-1998`, `the-house-of-amun-2026`, `guardians-2017`, `the-destructor`); `trending: true` on 11; zero entries missing `dateAdded`.
