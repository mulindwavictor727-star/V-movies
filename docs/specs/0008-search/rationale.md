# 0008 · Search: rationale

The decision record for [index.md](index.md). `/develop` does not need this file.

## Context

The scope row for Search (Slice 4) says client side search across titles, original titles, genres, and language with results updating without a backend, and explicitly leaves matching rules, ranking, and empty state behavior undecided. Spec 0001 fixed the stack and deferred `search()` matching rules to this feature; the accessor shipped as a case insensitive whole query substring match across title, originalTitle, language, translation, and genres. Spec 0004 already built the search field as a native GET form (`action="search.html" method="get"`, `name="q"`) that must keep working without JavaScript, and `search.html` exists as a shell with a stub `js/search.js`.

The forces: a static site with no backend and no build step; a single curated `movies.json` that every page already fetches once through `js/data/movies.js`; a prototype workflow tier where the build time self check plus a browser pass is the gate; and a WCAG AA baseline that makes the results region's announcements part of the contract, not polish.

## Options considered

### Option 1: Filter the fetched catalogue in the browser

Extend `search()` in `js/data/movies.js` into a real matcher (normalized terms, all terms must hit, relevance tiers) and let `js/search.js` render states on `search.html` while syncing `?q=` through the History API.

**Pros**:

- Zero infrastructure: no index files, no build artifacts, no external service, no secrets.
- Instant at catalogue scale; reuses the fetch and cache every page already pays for.
- Keeps the native form contract from spec 0004 intact.

**Cons**:

- Matching quality is capped at literal substring semantics; no fuzzy or stemming without extra code.
- Re scanning per keystroke does not scale to a very large catalogue.

### Option 2: Build time search index or prerendered result pages

Generate a static index (for example a JSON token map or one HTML page per query) at authoring or deploy time.

**Pros**:

- Fastest possible lookups and crawlable result pages if that ever matters.

**Cons**:

- Requires a build step the project deliberately does not have, plus a regeneration path in the content workflow.
- Index goes stale the moment `movies.json` changes unless the pipeline is perfect.
- Solves a performance problem that does not exist at this catalogue size.

### Option 3: External search service or backend endpoint

Query a hosted search product or a small API.

**Pros**:

- Best-in-class relevance, typo tolerance, and analytics out of the box.

**Cons**:

- Violates the static, no backend product constraint; adds credentials, cost, a network dependency, and an outage mode for a catalogue a visitor could filter faster locally.

## Rationale

Option 1 wins on every force that actually exists. The catalogue is small and curated, every page already loads it, and the project has no build step to hang an index on. Option 2 buys speed nobody needs and pays for it with a pipeline the zero build design forbids. Option 3 trades a solved problem for operational surface, secrets, and a failure mode, which is the exact pattern a Staff engineer rejects for a brochure scale catalogue.

The real cost accepted is matching sophistication: substring semantics with diacritic folding and three relevance tiers is honest, predictable, and enough for titles and genres. If recall proves weak once real content lands, the escape hatch is a spec 0003 schema extension (an optional keywords field) plus a matcher upgrade, both local changes. The runner up that came closest was Option 2, rejected purely on the no build step constraint, not on quality.
