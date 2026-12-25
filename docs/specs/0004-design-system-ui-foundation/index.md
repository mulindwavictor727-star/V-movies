# 0004. Design system and UI foundation

**Date**: 2026-12-25
**Status**: Accepted

## Summary

V Movies gets its visual language from the Stitch "Editorial Cinema" system: a dark charcoal canvas, warm ivory type, and restrained champagne gold accents. This spec locks those tokens into CSS custom properties, self hosts the three fonts, and ships the shared components every page needs: navigation, buttons, chips, search input, footer, movie card, and a skip link. The product spec's navy and electric blue direction is superseded by the Stitch mockups the scope already points at. The result is a `design.md` plus CSS that later page features build on without inventing a look.

## Requirements

**User stories**:

- As a page feature builder, I want one documented token set and component contract so every screen looks like the same product.
- As a visitor using a keyboard or screen reader, I want visible focus and semantic markup so the site is usable without a mouse.
- As a visitor on a slow connection, I want fonts and icons served from this site so pages do not depend on third party requests.
- As the content maintainer, I want a defined poster fallback so a missing image never breaks a card grid.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):

- **AC-1**: `assets/stitch_v_movies_platform_mockups/design.md` exists and documents the color tokens, type scale, spacing scale, radii, motion tokens, breakpoints, and the markup contract for every component this spec ships.
- **AC-2**: `css/style.css` defines every color, type, spacing, radius, and motion token as a custom property on `:root` using the Stitch Editorial Cinema values, and contains `@font-face` rules for the three font families.
- **AC-3**: Playfair Display, Raleway, and Spline Sans Mono are served as woff2 files from `assets/fonts/` with correct `font-display` behavior, and no page makes an external font request.
- **AC-4**: `css/components.css` implements the skip link, site navigation, primary and secondary buttons, genre chips, search input, footer, and movie card, each matching the markup contract in `design.md`, with hover, active, and disabled states where the component has them.
- **AC-5**: Every interactive element shows a visible `:focus-visible` ring (2px champagne gold outline with 2px offset) and every text and background pair meets WCAG 2.2 AA contrast.
- **AC-6**: The movie card renders its poster in a 2:3 frame linking to `movie.html?slug=...`; when the poster is missing or fails to load it shows a title placeholder tile (surface container low background, body md type in on surface variant, centered, 24px padding, 6px radius) instead of a broken image.
- **AC-7**: Motion uses the 150ms state change and 250ms media hover tokens, is disabled under `prefers-reduced-motion`, and nothing loops or pulses.
- **AC-8**: `css/responsive.css` implements mobile first `min-width` breakpoints at 480px, 768px, and 1024px with a 1280px max width container, and the card grid runs 2 columns below 768px, 3 columns at 768px, 4 columns at 1024px, and 5 columns at 1280px; the navigation remains fully usable at 390px width.
- **AC-9**: All shipped components render styled and navigable with JavaScript disabled (the poster fallback degrades to `alt` text in that case), and `npm run lint` and `npm run format:check` pass.

## Decision

**Chosen option**: Option 1: Adopt the Stitch Editorial Cinema system as the single visual source

Port the Stitch design system tokens and component contracts into the project as CSS custom properties and plain CSS, self host the fonts, and record the whole contract in `design.md`.

**Implementation skills**: `vanilla-web` (`baalimago/skills`, `.agents/skills/vanilla-web/`) · `wcag-accessibility` (`mrKanoh/wcag-accessibility-skill`, `.agents/skills/wcag-accessibility/`)

## Feature design

**Data model sketch**:

No persisted data. The "model" is the token inventory, all values sourced from `assets/stitch_v_movies_platform_mockups/v_movies_design_system.md`:

| Group      | Tokens                                                                                                                                       | Source values                                             |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Color      | `--color-*` for background, five surface tiers, on surface text, accent, accent container, secondary, outline, outline variant, error, scrim | Stitch color YAML block                                   |
| Type       | `--font-display`, `--font-body`, `--font-mono` plus one custom property or utility class per named style in the Stitch type scale            | Stitch typography YAML block                              |
| Space      | `--space-*` on the 4px/8px base: 4, 8, 16, 24, 32, 48px section                                                                              | Stitch spacing YAML block                                 |
| Radius     | `--radius-sm` 4px, `--radius-default` 6px, `--radius-md` 8px, `--radius-lg` 12px, `--radius-xl` 16px, `--radius-full`                        | Stitch rounded YAML block                                 |
| Motion     | `--duration-state` 150ms, `--duration-media` 250ms, `--ease-standard`, `--ease-media` cubic bezier                                           | Stitch motion YAML block                                  |
| Breakpoint | `--bp-sm` 480px, `--bp-md` 768px, `--bp-lg` 1024px, `--container-max` 1280px                                                                 | Decided in this spec (mockups show only 390px and 1280px) |

**State transitions** (if applicable):

No state machine. Interactive components carry the states `default`, `hover`, `active`, `focus-visible`, and `disabled` where applicable; `aria-current` marks the active nav item; `aria-expanded` is reserved for future disclosure components.

**API surface**:

The contract is markup plus CSS hooks, documented in `design.md`. Class names are kebab case.

| Component    | Markup hook                          | Key classes                                                                                                                                | Notes                                                                                                                                                                                |
| ------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Skip link    | first focusable element in body      | `.skip-link`                                                                                                                               | visually hidden until `:focus-visible`, targets `#main-content` which each page's `<main>` must carry                                                                                |
| Site nav     | `<header>` + `<nav>`                 | `.site-nav`, `.site-nav__link`, `.site-nav__link--active`                                                                                  | wordmark left, links right; default links Home, Search, Genres; `aria-current="page"` set in static markup per page                                                                  |
| Button       | `<a>` or `<button>`                  | `.btn`, `.btn--primary`, `.btn--secondary`, `.btn--ghost`                                                                                  | primary is gold pill with espresso label, ALL CAPS per voice rules; secondary uses secondary container colors; ghost is transparent with outline border, primary background on hover |
| Chip         | `<a>` or `<button>`                  | `.chip`, `.chip--active`                                                                                                                   | genre shortcuts and filters, pill radius; default surface container low with on surface variant text, active primary background with on primary text                                 |
| Search input | `<form>` + `<input>` + submit        | `.search-field`, `.search-field__input`, `.search-field__button`                                                                           | inline SVG search icon (24x24 viewBox, stroke width 2); `action="search.html" method="get"` so it works without JS                                                                   |
| Footer       | `<footer>`                           | `.site-footer`                                                                                                                             | wordmark plus tagline "One for all of us."                                                                                                                                           |
| Movie card   | `<a>` wrapping poster frame and text | `.movie-card`, `.movie-card__poster`, `.movie-card__poster-fallback`, `.movie-card__poster-img`, `.movie-card__title`, `.movie-card__meta` | 2:3 poster frame; fallback tile at z-index 0 under the img at z-index 1, revealed when the img fails                                                                                 |

**Value sourcing** (every value each action produces, computes, or displays names where it comes from; a required value with no named source is an undecided input, resolve it before this spec is done, do not leave the build to invent it):

| Action            | Value produced / displayed           | Source                                                                                                                                                                           |
| ----------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Movie card render | poster image path                    | `poster` field of each `movies.json` entry, per spec 0003                                                                                                                        |
| Movie card render | title, year, genres, language        | corresponding `movies.json` fields, per spec 0003                                                                                                                                |
| Movie card render | link target                          | `movie.html?slug=` plus the entry `slug` field, per spec 0003 and product spec URL structure                                                                                     |
| Movie card render | placeholder tile text                | movie `title` field; falls back to first letter of title when title is absent (validator makes title required, so this is defensive only)                                        |
| Movie card render | poster failure detection             | `error` event on the poster `img`; markup carries `onerror` hiding the img so the fallback tile beneath shows (progressive enhancement; without JS the `alt` text still renders) |
| Site nav          | link set and order                   | static markup per page; default Home, Search, Genres; this spec ships the structure, page features may extend it                                                                 |
| All components    | colors, type, spacing, radii, motion | token custom properties from the Stitch design system doc                                                                                                                        |
| Typography        | font files                           | woff2 binaries obtained from the Google Fonts repository and committed under `assets/fonts/`                                                                                     |
| Icons             | search and play glyphs               | inline SVG drawn for this spec, 24x24 viewBox, stroke width 2, no icon font                                                                                                      |

**Key invariants**:

- All visual values resolve through the `:root` custom properties; no component hardcodes a hex color, pixel spacing, or millisecond duration that duplicates a token.
- Dark theme only; `color-scheme: dark` stays declared and no light theme tokens exist.
- Every text and background pair meets WCAG 2.2 AA contrast; gold `#E5C483` is for accents, borders, and large or bold elements, never small body text on light surfaces.
- Components are semantic HTML plus CSS and remain styled and usable with JavaScript disabled.
- Fonts and icons are self hosted; no component may reference an external font, icon, or stock image service.
- File names stay kebab case; class names stay kebab case; JS function names stay camelCase.

**Security model**:

Static public site with no user accounts, no user data, and no backend. The only security relevant choice is self hosting fonts and inlining icons, which removes third party requests and the tracking and supply chain surface they carry. Movie descriptions and titles render through `textContent` or escaped markup in later features, never raw `innerHTML`.

**Configuration required**:

None. No new environment variables, credentials, or external services.

**Critical test scenarios** (each maps to an acceptance criterion in ## Requirements):

- Happy path: tokens load, fonts swap in, nav and a movie card render per the documented markup, verifies **AC-1**, **AC-2**, **AC-3**, **AC-4**
- Failure case: poster `src` 404s or is empty, the card shows the title placeholder tile and the grid keeps its rhythm, verifies **AC-6**
- Accessibility: Tab through nav, buttons, chips, and the search field; every stop shows the gold focus ring and all text pairs pass contrast, verifies **AC-5**
- Motion: with `prefers-reduced-motion: reduce` emulated, transitions and the poster scale are disabled, verifies **AC-7**
- Resilience: load a page with all JavaScript blocked; components stay styled and the search form still submits natively, verifies **AC-9**

## Build plan

Ordered for Tracer Bullet: the token strand runs end to end first, then each component thickens it. Each task names the ACs it satisfies.

1. Obtain Playfair Display woff2 at weights 500 and 600, Raleway woff2 at weights 400, 500, and 600, and Spline Sans Mono woff2 at weight 400 into `assets/fonts/`; add `@font-face` rules with `font-display: swap` and fallback stacks in `css/style.css`, satisfies **AC-2**, **AC-3**
2. Encode all color, type, spacing, radius, motion, and breakpoint tokens as custom properties on `:root` in `css/style.css`, plus base element styles (box sizing reset already present, body colors, image and link defaults, selection color), satisfies **AC-2**
3. Write `assets/stitch_v_movies_platform_mockups/design.md` first, documenting tokens, breakpoints, voice rules, and the full markup contract for every component, so the CSS implements to the contract rather than the reverse, satisfies **AC-1**
4. Implement `.skip-link`, `.site-nav`, `.btn` variants, `.chip`, `.search-field`, `.site-footer`, and `.movie-card` in `css/components.css` with all interactive states and the 2px gold `:focus-visible` ring with 2px offset, satisfies **AC-4**, **AC-5**, **AC-6**
5. Implement the poster fallback layering: `.movie-card__poster` is a 2:3 frame containing `.movie-card__poster-fallback` (title tile on surface container low) at z-index 0 with `.movie-card__poster-img` at z-index 1; the img's `onerror` adds a class that hides it, revealing the tile, satisfies **AC-6**
6. Implement mobile first `min-width` responsive rules in `css/responsive.css` at 480px, 768px, and 1024px with the 1280px container and the 2/3/4/5 column card grids, satisfies **AC-8**
7. Add `id="main-content"` to the `<main>` element of each existing page so the skip link has a target, satisfies **AC-4**
8. Run `npm run lint`, `npm run format`, verify every text and background pair against WCAG AA contrast ratios, and spot check each component at 390px, 768px, and 1280px widths with JS on and off and with `prefers-reduced-motion` emulated, satisfies **AC-5**, **AC-7**, **AC-9**

## Consequences

**Positive**:

- Every later page feature (homepage, categories, search, movie page, about, 404) builds on one documented visual contract instead of reinventing styling per page.
- The Stitch mockups become directly buildable; designers and builders share one vocabulary.
- Self hosted fonts and inline icons keep the site fast and free of third party requests, matching the zero cost, static architecture.
- WCAG AA focus and contrast rules are baked in once rather than audited per page later.

**Negative / tradeoffs**:

- The gold and ivory palette contradicts section 8 of `# V MOVIES.md` (navy, electric blue, white). The product spec prose is now stale and needs a follow up edit or an explicit note that the Stitch system supersedes it.
- Self hosting adds several hundred KB of font binaries to the repo; subsetted woff2 keeps this small but it is still weight a CDN would have hidden.
- Plain CSS custom properties mean no compile time checks on token names; typos surface as silently unset values, mitigated by the `design.md` contract and lint clean code review.

**Neutral**:

- `css/movie.css` stays a stub; movie page specific styles land with the movie page feature, not here.
- The nav ships its structure and styling; each page decides its own link set when built.
- Spec 0003 (data model) is still `In Progress`; this spec depends only on its documented field names (`slug`, `title`, `poster`, `year`, `genres`), which are already decided.

## Follow-up

- [ ] `# V MOVIES.md` section 8 still describes the navy and electric blue direction; update it to point at the Stitch Editorial Cinema system or record the supersession explicitly.
- [ ] After the build ships, run `/sync` so the design conventions (token names, component classes, the `design.md` location) are captured in the right context files.
- [ ] Consider a throwaway components preview page during `/check verify` so every component can be eyeballed in one place; not required by this spec.

## Rationale

Reasoning, options considered, and sources: see [rationale.md](rationale.md).
