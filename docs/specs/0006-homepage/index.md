# 0006. Homepage

**Date**: 2026-12-25
**Status**: In Progress

## Summary

The homepage becomes a discovery page instead of a plain catalogue dump. It gains a featured hero (poster, title, Watch and More Details buttons), a row of genre shortcut chips, a Trending Now row, and a Recently Added row, with the full catalogue grid kept at the bottom. Featured and trending movies are picked by hand through the `featured` and `trending` flags already in the data schema; Recently Added sorts by `dateAdded`. No new data fields and no backend are needed.

## Requirements

**User stories**:

- As a visitor, I want the homepage to lead with a featured movie so I know what to watch first.
- As a visitor, I want genre shortcuts so I can jump straight to a kind of movie I like.
- As a visitor, I want Trending Now and Recently Added rows so I can see what is hot and what is new without scrolling the whole catalogue.
- As a visitor, I want every movie still reachable on the homepage so nothing is hidden behind the new sections.
- As the content maintainer, I want featured and trending picks controlled by flags in `movies.json` so curation is a data edit, not a code change.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):

- **AC-1**: The homepage renders a featured hero above all other sections. The hero movie is the first entry in `movies.json` file order with `featured: true` (when several entries carry the flag, file order breaks the tie); when no entry has `featured: true`, the hero falls back to the entry with the newest valid `dateAdded`. The hero shows the movie poster (reusing the existing text tile fallback scaled to hero size when the poster is missing), title, year, and a genres meta line (comma separated, at most 3 genres shown followed by "+N more" when more exist), plus a Watch button and a More Details button. Both buttons link to `movie.html?slug=<slug>` with the slug run through `encodeURIComponent`; Watch carries the primary button style and More Details the secondary style. The hero poster image uses the same alt text convention as movie cards (`<title> poster`).
- **AC-2**: A genre shortcuts section renders one chip per unique genre present in the catalogue. Genres are deduplicated case insensitively, preserving the casing of first encounter, and sorted alphabetically with `localeCompare`. Entries with a missing or non array `genres` field contribute no chips, and non string genre values are ignored. Each chip links to `categories.html?genre=<genre>` with the genre URL encoded. The section is hidden when the catalogue has no genres.
- **AC-3**: A Trending Now section renders up to 8 movie cards for entries with `trending: true`, taking the first 8 in catalogue file order when more are flagged. The section is hidden when no entry is trending.
- **AC-4**: A Recently Added section renders up to 8 movie cards sorted by `dateAdded` descending. Entries with a missing or unparseable `dateAdded` sort after all valid dates, preserving catalogue file order among themselves and among equal dates. The section is hidden when the catalogue is empty.
- **AC-5**: The full catalogue grid still renders every movie card below the new sections, preserving the spec 0005 behaviour including its empty and load error messages.
- **AC-6**: Section order on the page is: featured hero, genre shortcuts, Trending Now, Recently Added, catalogue grid. Each section uses a semantic `h2` heading so screen reader users can navigate by section.
- **AC-7**: Every section hides gracefully rather than rendering an empty shell, using the `hidden` attribute on the section container (kept in the DOM, skipped by screen readers and not focusable): hero hidden only when the catalogue is empty or fails to load (the dateAdded fallback always yields a movie when any movie exists), Trending Now hidden with no trending entries, Recently Added hidden with no entries, genre shortcuts hidden with no genres. Until the catalogue resolves, all dynamic sections stay hidden; there is no skeleton or spinner.
- **AC-8**: A catalogue load failure shows the existing error message pattern and no section renders partial or broken content; hero, rows, and grid all stay hidden or show their graceful state.
- **AC-9**: All new interactive elements (hero buttons, genre chips, row cards) are keyboard reachable with visible focus, and hero imagery carries correct alt text or is marked decorative per the existing poster conventions.

## Decision

**Chosen option**: Option 1: Flag driven editorial selection

Featured and trending movies come from the `featured` and `trending` boolean fields in `movies.json`; Recently Added and the no featured fallback sort by `dateAdded` descending.

**Implementation skills**: `vanilla-web` (`baalimago/skills`, `.agents/skills/vanilla-web/`) · `wcag-accessibility` (`mrKanoh/wcag-accessibility-skill`, `.agents/skills/wcag-accessibility/`)

## Feature design

**Data model sketch**:

No schema changes. The homepage reads the existing `movies.json` entry shape from spec 0003:

| Field       | Type              | Required | Use on homepage                                          |
| ----------- | ----------------- | -------- | -------------------------------------------------------- |
| `slug`      | string            | yes      | hero and card links to `movie.html?slug=`                |
| `title`     | string            | yes      | hero title, card title, genre chip labels use `genres`   |
| `year`      | number            | yes      | hero meta line                                           |
| `genres`    | string[]          | yes      | hero meta line, genre shortcut chips                     |
| `poster`    | string            | yes      | hero image, card poster (existing fallback when missing) |
| `featured`  | boolean           | yes      | hero selection (first `true` in file order)              |
| `trending`  | boolean           | yes      | Trending Now selection                                   |
| `dateAdded` | string (ISO date) | yes      | hero fallback and Recently Added sort, descending        |

**State transitions**: none; the page is a pure read of the catalogue.

**API surface**:

Client side only; no HTTP endpoints. New pure async accessors on `js/data/movies.js` (the only module that touches the JSON), each returning arrays or single entries derived from the cached catalogue:

| Function           | Signature                       | Returns                                                                                        | Notes                             |
| ------------------ | ------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------- |
| `getFeatured`      | `() => Promise<object \| null>` | first entry with `featured: true` in file order, else newest by valid `dateAdded`, else `null` | single hero pick                  |
| `getTrending`      | `() => Promise<object[]>`       | entries with `trending: true`, file order                                                      | row source, capped at render time |
| `getRecentlyAdded` | `(limit) => Promise<object[]>`  | entries sorted `dateAdded` desc, invalid dates last, capped at `limit`                         | row source                        |
| `getGenres`        | `() => Promise<string[]>`       | unique genre names deduplicated case insensitively, sorted with `localeCompare`                | chip source                       |

**Presentation contract**: the hero is a new `.hero` block composed from existing tokens and button styles in `css/`; the two rows are horizontal scroll containers reusing `.movie-card` inside a scroll snap row with a hidden scrollbar (native scroll keeps keyboard and touch working, no custom carousel or arrow key handling). Genre chips reuse the existing `.chip` component. All section wrappers carry `hidden` until populated.

**Value sourcing**:

| Action                    | Value produced / displayed        | Source                                                                     |
| ------------------------- | --------------------------------- | -------------------------------------------------------------------------- |
| Render hero               | hero movie entry                  | `getFeatured()` over `movies.json` (`featured` flag, `dateAdded` fallback) |
| Render hero               | poster image, title, year, genres | movie entry fields via `getFeatured()`                                     |
| Watch / More Details href | `movie.html?slug=`                | `slug` field of the hero entry                                             |
| Render genre chips        | chip label and `?genre=` param    | `genres` fields aggregated by `getGenres()`                                |
| Render Trending Now       | up to 8 cards                     | `getTrending()`, capped at 8, rendered via `createMovieCard`               |
| Render Recently Added     | up to 8 cards                     | `getRecentlyAdded(8)`, rendered via `createMovieCard`                      |
| Render catalogue grid     | all movie cards                   | existing `getAll()` path, unchanged                                        |

**Key invariants**:

- A section with zero qualifying movies renders nothing (no heading, no empty shell), except the hero which always has a movie whenever the catalogue is non empty.
- `dateAdded` descending is the only sort for Recently Added; ties preserve catalogue file order.
- The catalogue grid always shows every renderable movie regardless of what the rows show; rows are discovery shortcuts, not filters.
- All catalogue reads go through `js/data/movies.js`; no page module fetches `movies.json` directly.

**Security model**:

Public read only surface, same as the rest of the site. No user input is accepted beyond the existing `?genre=` link target, which Slice 3 will treat as a display filter. No compliance scope applies.

**Configuration required**:

None. No new environment variables, credentials, or dependencies.

**Critical test scenarios** (each maps to an acceptance criterion in ## Requirements):

- Happy path: catalogue with flagged and unflagged movies renders hero, genre chips, both rows, and the full grid in order, verifies **AC-1** to **AC-6**
- Failure case: `movies.json` fetch fails or returns empty; error message or hidden sections, no partial render, verifies **AC-7**, **AC-8**
- Edge case: catalogue where no movie has `featured: true` or `trending: true`; hero falls back to newest `dateAdded`, Trending Now hides, verifies **AC-1**, **AC-3**, **AC-7**
- Accessibility: keyboard tab reaches hero buttons, chips, and row cards with visible focus, verifies **AC-9**

## Build plan

Build approach: Tracer Bullet. The data accessors and one render path are thickened slice by slice; each task leaves the page working.

1. Add `getFeatured`, `getTrending`, `getRecentlyAdded`, and `getGenres` accessors to `js/data/movies.js` with JSDoc, satisfying **AC-1** to **AC-4**
2. Add the homepage render module (`js/homepage.js` or equivalent) that composes hero, genre chips, and the two rows from those accessors, satisfying **AC-1** to **AC-4**, **AC-6**, **AC-7**
3. Add the hero markup and styles (poster with scrim, title, meta, Watch and More Details buttons) to `index.html` and `css/`, satisfying **AC-1**, **AC-9**
4. Add genre chip row, Trending Now row, and Recently Added row markup, styles, and horizontal scroll behaviour reusing `.movie-card` and `.chip`, satisfying **AC-2** to **AC-4**, **AC-6**, **AC-9**
5. Wire `js/app.js` to render the new sections above the existing catalogue grid and confirm empty, error, and single movie states, satisfying **AC-5** to **AC-8**
6. Run lint, format check, catalogue validation, and a browser pass across the section order and keyboard flow, satisfying **AC-6**, **AC-9**

## Consequences

**Positive**:

- The homepage finally behaves like a discovery page: a clear hero, shortcuts into genres, and fresh/trending rows above the full grid.
- Curation becomes a `movies.json` edit; no code change is needed to promote or demote a movie.
- All selection logic lives in `js/data/movies.js` as pure functions, consistent with the project's purity rules and easy to unit test later.

**Negative / tradeoffs**:

- `featured` and `trending` rely on human discipline; a forgotten flag means a stale or missing pick (mitigated only by the hero's dateAdded fallback).
- Genre chips link to `categories.html?genre=X`, which the current stub ignores; the links are forward contracts that only become useful when Slice 3 lands.
- A movie can appear in the hero, a row, and the grid on the same page; accepted as normal for discovery layouts at this catalogue size.

**Neutral**:

- New CSS for the hero and row layouts joins the existing token and component system; no new dependencies.
- The `?genre=` URL contract should be recorded so the categories feature implements the matching reader.

## Follow-up

- [ ] Categories feature (Slice 3) should read `?genre=` from the URL so homepage genre chips land on a filtered list; record the param name contract when that spec is written.
- [ ] Consider a validator warning when more than one movie has `featured: true`, since the spec resolves multiples by file order (spec 0003 extension).
- [ ] Genre names are unvalidated free text in the schema; the categories feature should treat `?genre=` defensively since chips URL encode but do not sanitize (spec 0003 extension if genre vocabulary is ever formalized).
- [ ] Local branch is behind `origin/main`; pull before building.

## Rationale

Reasoning, options considered, and sources: see [rationale.md](rationale.md).
