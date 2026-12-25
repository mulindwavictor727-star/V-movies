# 0007 · Categories

**Status**: Assumed
**Date**: 2026-12-26
**Authorized by**: mulindwavictor727-star, during /develop

## Owed decision

The categories page behaviour when `categories.html` is opened with no `?genre=` param, and when `?genre=` names a genre no catalogue entry carries. The scope fixes only that unknown genres show a graceful empty state; it does not say whether a missing param defaults to a collection or prompts for one, and it does not fix the case sensitivity of genre matching.

## Assumption built on

- A missing or blank `?genre=` defaults to the first genre alphabetically (the casing and ordering of `getGenres()` in `js/data/movies.js`), mirroring the hero's fallback philosophy from spec 0006, so the page always shows a collection when the catalogue has genres.
- A present but unmatched `?genre=` is treated as unknown: the genre tiles still render with nothing selected, and the movies section shows a graceful empty state.
- Genre matching is case insensitive on trimmed names, consistent with the case insensitive dedupe in `getGenres()`; display always uses the canonical casing from the catalogue.
- Page composition follows the Stitch `genre_browsing` mockup and `design.md`: an "Explore Genres" heading with a curated collections count, a grid of genre tiles showing each genre's film count with the selected tile marked, then a "<Genre> Cinema" section with a showing count and the standard `.movie-grid` of movie cards.

## Code area

`js/data/movies.js` (new accessors), `js/categories.js`, `categories.html`, `css/categories.css`

## Requirements

- Every genre in the catalogue lists its movies; multi genre movies appear under each of their genres.
- Unknown genres show a graceful empty state.
- Genre tiles link to `categories.html?genre=<genre>` with the genre URL encoded (contract from spec 0006 AC-2).

## Ratify

This decision was recorded by /develop, not deliberated. Run `/architect categories`
to deliberate and ratify it. Until then it stays flagged as an owed decision; it does not block marking the feature `done`.
