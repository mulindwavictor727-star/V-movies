# 0009 · About & 404 pages

**Status**: Accepted
**Date**: 2026-12-26

Recorded retroactively by `/develop` at the engineer's request so the feature's
verify steps have a home. The load bearing decisions were already settled
elsewhere: spec 0001 fixed that `404.html` is authored statically and Vercel
serves it for unmatched URLs, distinct from the in page movie not found state
(spec 0005 AC-7), and the product spec (`# V MOVIES.md` sections 4E, 10, 14)
fixed the About page's purpose and the "One for all of us." slogan.

## Requirements

- **AC-1**: `about.html` renders the V Movies concept content: what the site
  is, why it exists, and what to expect, plus actions into the catalogue and
  search.
- **AC-2**: `404.html` renders a styled not found page with recovery actions,
  and is served for unknown URLs.
- **AC-3**: About is reachable from the site navigation on every page.

## Decision

- About copy is synthesized from the product spec's overview, problem
  statement, and product vision sections; no invented claims.
- Page composition uses the shared primitives from spec 0004 plus a new
  `css/static-pages.css` for prose sections, lists, and the centered 404
  block. All values are design tokens.
- Unknown movie slugs keep the spec 0005 in page not found state; `404.html`
  covers URLs that match no file. `serve` returns a bare 404 locally; Vercel
  serves `404.html` automatically in production.

## Build plan

1. Compose and style `about.html` and `404.html`, satisfies **AC-1**, **AC-2**
2. Add the About nav link across pages and update the `design.md` nav
   contract, satisfies **AC-3**
3. Lint, format, validate, and dev server pass, satisfies **AC-1** to
   **AC-3**
