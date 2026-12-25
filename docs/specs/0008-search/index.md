# 0008. Client side search across the catalogue

**Date**: 2026-12-26
**Status**: In Progress

## Summary

Search ships as the existing `search.html` page plus a dedicated search section on the homepage. A query filters the movie catalogue already loaded in the browser, matching every word against titles, original titles, genres, language, and translation, with title matches ranked ahead of genre and language matches. There is no backend and no build step: the page reads `?q=` from the URL, filters live as you type, and the form still works as plain HTML when JavaScript is off.

## Requirements

**User stories**:

- As a viewer, I want to type a title, genre, or language and see matching films immediately so that I can find something to watch without browsing every page.
- As a viewer, I want my search to survive a reload or a shared link so that `search.html?q=dune` opens the same results for anyone.
- As a viewer using a screen reader, I want result changes announced and a count of matches so that I know when filtering finished.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):

- **AC-1**: `search.html?q=<term>` renders one shared movie card per match, each linking to `movie.html?slug=...`.
- **AC-2**: Matching folds case and diacritics; the query splits on whitespace and every term must appear as a substring of the movie's combined searchable text (title, originalTitle, genres, language, translation). Punctuation and regex metacharacters are literal text, never patterns.
- **AC-3**: Results sort by relevance tier: movies matching in title or originalTitle first, then genre matches, then language or translation matches; catalogue file order inside a tier; a movie's tier is the weakest tier any single term needed.
- **AC-4**: Typing in the field updates the results and the `?q=` parameter live without a reload; submitting the form produces the same state; with JavaScript disabled the native GET form still lands on `search.html?q=...`.
- **AC-5**: A missing, empty, or whitespace only query shows a prompt state describing what can be searched, never the full catalogue.
- **AC-6**: A query with no matches shows a message naming the query, a way to clear it, and a link to the genres page.
- **AC-7**: A visible count line reports the number of matches for the current query, and the results container is `aria-live="polite"`.
- **AC-8**: A clear control empties the input, removes `?q=`, and restores the prompt state.
- **AC-9**: A catalogue load failure shows the standard error message instead of results or the prompt.
- **AC-10**: `index.html` gains a dedicated search section between the hero and the genre chips: a GET form posting to `search.html` that works without JavaScript.

## Decision

**Chosen option**: Option 1: Filter the fetched catalogue in the browser

Client side filtering over the `movies.json` catalogue that every page already loads through `js/data/movies.js`. No index files, no build step, no external service.

## Rationale

Reasoning and options considered: see [rationale.md](rationale.md).

## Feature design

**Data model sketch**:

No schema change. `data/movies.json` and its validator (spec 0003) are untouched. Search reads existing fields only: `title`, `originalTitle`, `genres[]`, `language`, `translation`. Result cards render the existing card fields via `createMovieCard()` (spec 0005): `slug`, `title`, `poster`, `genres`, `year`, `language`.

**State transitions**:

The results region on `search.html` has four states driven by (query text, catalogue status):

- `idle`: missing, empty, or whitespace only query → prompt state (AC-5)
- `results`: query with one or more matches → count line plus card grid (AC-1, AC-7)
- `no matches`: query with zero matches → message naming the query, clear action, genres link (AC-6)
- `error`: catalogue load failure → standard error message (AC-9)

Any input, submit, or clear event re-evaluates the state. There is no history: `?q=` syncs with `history.replaceState`, so typing never spams the back button and the back button leaves `search.html` entirely (typing history is intentionally not preserved).

Page details fixed by the cross check:

- Prompt state copy: the heading stays `Search`; body text reads "Search titles, genres, and languages across the catalogue." followed by one chip per genre from `getGenres()` (all of them, same `.chip` style and `categories.html?genre=` links as the homepage chips, spec 0006).
- Count line format: `Showing N result` or `Showing N results` (pluralized on N) ` for "<query>"`, matching the categories page "Showing N titles" pattern.
- No matches message: `No films found for "<query>".` plus a clear action and a plain link to `categories.html` (no param).
- Error message reuses the exact constant `The catalogue could not be loaded. Please try again later.` shared with `app.js` and `categories.js`.
- Results grid reuses the shared `.movie-grid` class.
- On load, a present `?q=` pre-fills the input with the decoded query text.
- Input events are debounced 150ms before filtering and URL sync, so screen readers are not flooded on every keystroke.
- With JavaScript enabled, submit is `preventDefault`ed (live state already reflects the query); the submit button exists for the no JavaScript path.
- The clear control is a `type="button"` inside `.search-field__control` after the input, labeled "Clear search"; activating it returns focus to the input.
- An empty catalogue that loads successfully behaves like any other query: zero matches shows the no matches state.

**API surface**:

| Function        | Location            | Inputs                                 | Outputs                                                                                                      | Errors                                      |
| --------------- | ------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| `search(query)` | `js/data/movies.js` | query string                           | `Promise<object[]>`: matches sorted by tier then catalogue order; `[]` for blank queries and on load failure | none thrown; callers check `hasLoadError()` |
| page module     | `js/search.js`      | `?q=` param, input/submit/clear events | renders the four states above                                                                                | n/a                                         |

Matching contract (precise, so the build does not guess):

- Normalize each value with `value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()`; apply to the query and to every field value before comparing.
- Split the normalized query on whitespace and drop empty terms.
- A movie matches when every term is a substring of its combined normalized searchable text (the five fields joined with spaces).
- Per term, the best tier is 1 when the term appears in `title` or `originalTitle`, else 2 when it appears in any `genres` entry, else 3 when it appears in `language` or `translation`.
- A movie's tier is the highest numbered (weakest) tier its terms needed. Sort by tier ascending; ties keep catalogue file order, implemented by decorating entries with their index so the order does not rely on sort stability.

**Value sourcing** (every value an action produces, computes, or displays names where it comes from):

| Action              | Value produced / displayed          | Source                                                                                                                         |
| ------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| read query          | current query text                  | `URLSearchParams.get('q')` on load; the search input's value while typing                                                      |
| URL update          | `?q=` parameter                     | derived from the input value via `history.replaceState`                                                                        |
| results list        | matching movies                     | `search(query)` in `js/data/movies.js`                                                                                         |
| count line          | "Showing N result(s) for \"query\"" | `results.length` plus the current query text                                                                                   |
| prompt state        | fixed copy plus one chip per genre  | static copy; `getGenres()` for chip names, linking to `categories.html?genre=` (same pattern as the homepage chips, spec 0006) |
| card contents       | poster, title, meta, link           | the movie object through `createMovieCard()` (spec 0005)                                                                       |
| error message       | load failure text                   | `hasLoadError()` flag (spec 0001 pattern)                                                                                      |
| homepage search box | destination URL                     | static form `action="search.html" method="get"`, input `name="q"`; no JavaScript required                                      |

**Key invariants**:

- `search()` with an empty or whitespace only query returns `[]`; matching is pure, never mutates the catalogue, and ordering is deterministic.
- Query text reaches the DOM only through `textContent`, never `innerHTML`.
- `?q=` always mirrors the input value while on the page; `replaceState` means the back button leaves the search page rather than stepping through typing history.
- Result ordering is total: tier ascending, then catalogue file order.

**Security model**:

Public read only feature. No authentication, no user data, no stored state, no compliance scope. The query is plain text rendered via `textContent`; there is no HTML injection surface. No new endpoints, credentials, or environment variables.

**Critical test scenarios** (each maps to an acceptance criterion in `## Requirements`):

- Happy path: open `search.html?q=dune`, see matching cards and a count; type to narrow live and watch `?q=` update; submit the form to the same state, verifies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-7**
- Failure case: `movies.json` fails to load, the page shows the error message and never crashes or shows stale results, verifies **AC-9**
- Edge case: queries like `"  dune   part  "`, `"[a-z]+"`, or accented text match literally and predictably; a whitespace only query shows the prompt, verifies **AC-2**, **AC-5**

## Build plan

Ordered thin end to end first (Tracer Bullet): the search page works from a URL before any polish, then the homepage entry point lands on a working page.

1. Extend `search(query)` in `js/data/movies.js` with normalization, whitespace term splitting, AND substring matching across the five fields, tier sorting, and `[]` for blank queries; add the missing JSDoc, satisfies **AC-2**, **AC-3**
2. Extend `search.html` with the results region: card grid, `aria-live` count line, prompt block with a genre chip container, no matches block, error message element, and a clear control in the search field, satisfies **AC-1**, **AC-5**, **AC-6**, **AC-7**, **AC-8**, **AC-9**
3. Implement `js/search.js`: read `?q=`, render the four states, wire input to live filtering plus `history.replaceState`, submit to the same path, and the clear control, satisfies **AC-1**, **AC-4**, **AC-7**, **AC-8**, **AC-9**
4. Add the dedicated search section to `index.html` between the hero and genre chips with a GET form to `search.html`, styled via the existing `.search-field` contract, satisfies **AC-10**
5. Lint, format, `npm run validate`, and a browser pass over all four states, keyboard flow, and the no JavaScript form fallback, verifies **AC-1** through **AC-10**

## Consequences

**Positive**:

- Zero new infrastructure: no index files, no build step, no external service, no secrets.
- Results are instant because the catalogue is already fetched and cached by every page.
- The live region and count line make filtering usable with a screen reader, and the native form keeps the feature working without JavaScript.
- `search()` becomes a real catalogue query the content workflow and future features can reuse.

**Negative / tradeoffs**:

- Matching is literal substring only: no typo tolerance, no stemming, no prefix boosting. "colour" will not match "color"; diacritic folding covers accents but not deeper spelling variants such as ß versus "ss" or ligatures.
- Ranking is coarse (three tiers, catalogue order inside). A future keyword or alias field (a spec 0003 schema extension) may be needed if recall proves weak.
- Every keystroke re-scans the whole catalogue. Trivial at the current curated size; a large catalogue would need a prebuilt index.
- `search()` changes meaning: a blank query now returns `[]` instead of every movie. Its only consumer is this feature, so nothing else breaks.

**Neutral**:

- `search.html` gains real behavior for the first time; the page shell and form already existed from spec 0004.
- The homepage gains one more section between hero and chips, slightly lengthening the scroll before Trending Now.

## Follow-up

- [ ] Decide `noindex` for `search.html` when the SEO spec (scope feature 10) runs; search result pages are usually excluded from indexes.
- [ ] AGENTS.md references community skills (`vanilla-web`, `wcag-accessibility`, `accessibility-engineering`, `vitest-skill`) that are not installed under `.agents/skills/`; `/audit` or `/sync` should reconcile the list.
- [ ] If the catalogue grows past a few hundred entries, revisit matching (fuzzy or prefix rules, an optional keywords field via a spec 0003 extension).
