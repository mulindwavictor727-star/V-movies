# Scope: V Movies

A static, YouTube powered movie discovery site. Viewers browse a curated catalogue with accurate titles, posters, genres, and descriptions, and watch embedded YouTube videos without leaving the site. Built from the product spec in `# V MOVIES.md`.

**Build approach:** Tracer Bullet (prove the whole pipe works before building any part of it fully; each slice thickens one strand of a working thread).
**Workflow:** Prototype (just `/develop` per feature, rely on its build time self check and your own eye; `/architect` still applies wherever a decision is owed).

_These are recommendations to keep your build orderly, not requirements. Skip anything that does not fit: if you already know how to build a feature, use `/develop` and skip `/architect`. You decide when a feature is `done`._

## At a glance

| #   | Feature                       | Phase      | Status      |
| --- | ----------------------------- | ---------- | ----------- |
| 1   | Stack & architecture          | Foundation | done        |
| 2   | Coding standards & tooling    | Foundation | done        |
| 3   | Movie catalogue data model    | Foundation | done        |
| 4   | Design system & UI foundation | Foundation | done        |
| 5   | Catalogue loop & movie page   | Slice 1    | done        |
| 6   | Homepage                      | Slice 2    | done        |
| 7   | Categories                    | Slice 3    | done        |
| 8   | Search                        | Slice 4    | done        |
| 9   | About & 404 pages             | Slice 5    | done        |
| 10  | SEO & discoverability         | Slice 6    | done        |
| 11  | Responsive & performance pass | Slice 7    | done        |
| 12  | Deployment pipeline           | Launch     | done        |
| 13  | Content workflow              | Launch     | in-progress |

## Foundations

### 1. Stack & architecture · Beta

Decide and record the stack: static HTML/CSS/vanilla JS per the spec, project layout, how JSON is loaded, how the single movie template resolves slugs, and what tooling the scaffold needs. The product spec already fixes the big calls (no framework, no backend, Vercel), so the spec mostly pins down structure and conventions.
**Done when:** an architecture spec records the decisions and the empty scaffold boots locally and passes build.
spec [0001](../specs/0001-stack-and-architecture/index.md) · code in `.`

- [x] Decide the stack (spec): `/architect stack & architecture`
- [x] Scaffold from the decision: `/develop stack & architecture`
- [x] Verify it: `/check verify stack & architecture`
- [ ] Test it: `/test stack & architecture` (skipped)

### 2. Coding standards & tooling

Capture conventions into root `AGENTS.md` from the real scaffolded project, then install lint, format, and pre commit enforcement.
**Done when:** `AGENTS.md` reflects the real stack and lint/format run clean on the scaffold.
spec [0002](../specs/0002-coding-standards-and-tooling/index.md) (assumed, owes ratification) · code in `.`

- [x] Capture conventions + tooling choices: `/audit`
- [x] Install the tooling: `/develop tooling`

### 3. Movie catalogue data model · Beta

The `movies.json` schema and its rules: required fields, slug format, genre vocabulary, featured and trending flags, language and translation fields, poster asset paths, and how duplicates and bad entries are caught before deploy.
**Done when:** the schema and validation rules are specified well enough that a movie entry can be added without further decisions.
spec [0003](../specs/0003-movie-catalogue-data-model/index.md) · code in `scripts/`

- [x] Design it (spec): `/architect movie catalogue data model`
- [x] Build it: `/develop movie catalogue data model`
  - [x] Validator script: field rules, uniqueness, poster checks, grouped output (AC-1 to AC-7, AC-9)
  - [x] Pre commit gate: `npm run validate` plus lint-staged wiring and README note (AC-8)
  - [x] End to end proof against fixtures and the empty catalogue (AC-2, AC-3)
- [x] Verify it: `/check verify movie catalogue data model`
- [x] Test it: `/test movie catalogue data model`

### 4. Design system & UI foundation

The visual language: dark cinematic theme per the spec (deep navy and black, electric blue accent, white type), movie card component, layout primitives, and base responsive behavior. The Stitch mockups and `stitch_v_movies_platform_mockups/v_movies_design_system.md` already exist and should feed this.
**Done when:** `design.md` plus base components cover type, color, spacing, cards, and focus/keyboard states.

- [x] Design it (spec): `/architect design system & UI foundation`
- [x] Build it: `/develop design system & UI foundation`
  - [x] Fonts, tokens, and base styles in `css/style.css` (AC-2, AC-3)
  - [x] `design.md` component contract in the Stitch folder (AC-1)
  - [x] Shared components and poster fallback in `css/components.css` (AC-4, AC-5, AC-6)
  - [x] Responsive rules, skip link targets, and verification pass (AC-5, AC-7, AC-8, AC-9)
        spec [0004](../specs/0004-design-system-ui-foundation/index.md) · code in `css/`, `assets/fonts/`, `assets/stitch_v_movies_platform_mockups/design.md`

## Slice 1: Catalogue loop & movie page

### 5. Catalogue loop & movie page

The walking skeleton, merged with the first real slice: load `movies.json`, render movie cards from data, and serve `movie.html?slug=...` with title, poster, description, genres, language, year, and a responsive embedded YouTube player with graceful fallback when a video cannot embed.
**Done when:** one real movie travels JSON → card → details page → playable embed, end to end.

- [x] Design it (spec): `/architect catalogue loop & movie page`
- [x] Build it: `/develop catalogue loop & movie page`
  - [x] Seed entry, poster asset, and card renderer (AC-1, AC-2)
  - [x] Catalogue grid on `index.html` with empty and error states (AC-2, AC-8, AC-10)
  - [x] Movie details render: meta, poster, description, page title, not found and error states (AC-3, AC-7, AC-8, AC-10)
  - [x] Click to load YouTube player with fallback panel (AC-4, AC-5)
  - [x] Related movies row and final lint, validate, and browser pass (AC-6, AC-9)

spec [0005](../specs/0005-catalogue-loop-and-movie-page/index.md) · code in `js/`, `css/`, `data/`, `serve.json`

## Slice 2: Homepage

### 6. Homepage

The main discovery page: featured movie hero with Watch and More Details actions, genre shortcuts, Trending Now row, Recently Added sorted by date, and the catalogue grid kept below. Featured and trending come from the `featured` and `trending` flags; the hero falls back to newest `dateAdded` when nothing is flagged.
**Done when:** every section renders from real catalogue data, featured and trending follow the decided rule, and empty states look intentional.

- [x] Design it (spec): `/architect homepage`
- [x] Build it: `/develop homepage`
  - [x] Catalogue accessors for featured, trending, recently added, and genres (AC-1 to AC-4)
  - [x] Homepage render module plus hero, chip row, and card rows markup and styles (AC-1 to AC-4, AC-6, AC-7, AC-9)
  - [x] Wire sections above the catalogue grid and confirm empty, error, and single movie states (AC-5 to AC-8)
  - [x] Lint, format, validate, and browser pass on section order and keyboard flow (AC-6, AC-9)

spec [0006](../specs/0006-homepage/index.md) · code in `js/`, `css/`, `index.html`

## Slice 3: Categories

### 7. Categories

Genre listing page where picking a genre shows its movies; multi genre movies appear under each of their genres.
**Done when:** every genre in the catalogue lists its movies and unknown genres show a graceful empty state.

- [x] Build it: `/develop categories`
  - [x] Genre count and per genre movie accessors in `js/data/movies.js`
  - [x] Genre tile grid and selected collection markup, styles, and `?genre=` reader in `js/categories.js`
  - [x] Lint, format, validate, and browser pass on selection, default, unknown genre, and error states

spec [0007](../specs/0007-categories/index.md) (assumed, owes ratification) · code in `js/`, `css/`, `categories.html`

## Slice 4: Search

### 8. Search

Client side search across titles, original titles, genres, and language with results updating without a backend. Matching rules, ranking, and empty state behavior need deciding.
**Done when:** a query returns matching movies live, results link to movie pages, and no matches shows a useful message.

- [x] Design it (spec): `/architect search`
- [x] Build it: `/develop search`
  - [x] Catalogue matcher: normalized all terms substring matching with relevance tiers in `js/data/movies.js` (AC-2, AC-3)
  - [x] Search page states (results, prompt, no matches, error) with live `?q=` sync, count line, and clear control (AC-1, AC-4 to AC-9)
  - [x] Homepage dedicated search section with GET form to `search.html` (AC-10)
  - [x] Lint, format, validate, and browser pass over all states and the no JavaScript fallback (AC-1 to AC-10)

spec [0008](../specs/0008-search/index.md) · code in `js/`, `css/`, `search.html`, `index.html`

## Slice 5: About & 404 pages

### 9. About & 404 pages

The About page explaining the V Movies concept ("One for all of us.") and a custom 404 page for bad movie slugs and dead links.
**Done when:** About renders the concept content and any unknown slug or URL lands on the 404 page.

- [x] Build it: `/develop about & 404 pages`
  - [x] About page sections (concept, purpose, expectations) plus catalogue and search actions in `about.html`
  - [x] 404 page composition: code display, heading, message, and recovery actions in `404.html`
  - [x] Shared static page styles in `css/static-pages.css` using design tokens only
  - [x] About link added to site nav on all pages; nav contract updated in `design.md`
  - [x] Lint, format, validate, and dev server pass on both pages and unknown URLs

spec [0009](../specs/0009-about-and-404-pages/index.md) · code in `about.html`, `404.html`, `css/static-pages.css`

## Slice 6: SEO & discoverability

### 10. SEO & discoverability

Unique titles, meta descriptions, Open Graph tags, canonical URLs, sitemap, robots.txt, and alt text. The open decision is how per movie metadata is delivered on a single static `movie.html` template (for example prerendered variants vs client side injection and what crawlers actually see).
**Done when:** every page type exposes correct metadata and a sitemap plus robots.txt are served.

- [x] Design it (spec): `/architect SEO & discoverability`
- [x] Build it: `/develop SEO & discoverability`
  - [x] SEO generator core: `scripts/generate-seo.mjs`, `SITE_ORIGIN`, managed meta blocks on static pages, `sitemap.xml`, `robots.txt` (AC-1, AC-2, AC-9)
  - [x] Generated `/movie/<slug>/` pages: full static body, head metadata, JSON-LD, extracted click to load player (AC-1 to AC-6)
  - [x] Clean URL cutover: `movie.html` and `categories.html` redirects, link updates, `/genre/<name>/` pages (AC-7, AC-8, AC-10)
  - [x] Regenerate, lint, format, validate, and raw HTML verification pass (AC-1 to AC-11)

spec [0010](../specs/0010-seo-and-discoverability/index.md) · code in `scripts/`, `js/`, `movie/`, `genre/`

## Slice 7: Responsive & performance pass

### 11. Responsive & performance pass

Verify and tighten the whole site across desktop, tablet, and phones: layout breakpoints, readable descriptions, comfortable playback, lazy loaded posters and players, minimal JavaScript, graceful handling of missing fields.
**Done when:** all pages pass a device spot check and Lighthouse style performance is acceptable on the heaviest page.

- [x] Build it: `/develop responsive & performance pass`
  - [x] Flow field cost: DPR cap, area scaled particles, pause offscreen, mount after load
  - [x] Media priority: eager fetchpriority hero and player posters, lazy cards, font preloads
  - [x] Responsive pass: no horizontal overflow at phone width, nav tap targets, wrapping footer
  - [x] CDP probe spot check across all page types, lint, validate, and tests green

spec none (verification pass over specs 0004 to 0010) · code in `css/`, `js/`, `scripts/generate-seo.mjs` · verify [0011](../specs/0011-responsive-performance-pass/verify.md)

## Launch

### 12. Deployment pipeline

GitHub repository for the source, Vercel connected to the production branch so every push deploys automatically, and a clean deploy of the static site.
**Done when:** pushing to the production branch produces a live Vercel deployment of the site.

- [x] Build it: `/develop deployment pipeline`
  - [x] Full site promoted to `main` via PR #12; Vercel production deploy reported success on the merge commit
  - [x] CI workflow (`.github/workflows/ci.yml`): lint, format, validate, tests, SEO drift check on pushes to `main`/`dev` and PRs
  - [x] `.vercel/` ignored; README documents the `feat` to `dev` to `main` flow
  - [x] Engineer confirmed the production URL serves the site publicly (canonical domain fix shipped via PRs #16 and #17)

spec none (builds on spec 0001 hosting decision) · code in `.github/`, `README.md`

### 13. Content workflow · in-progress

The repeatable process for adding movies: verify the YouTube source, extract the video ID, gather poster art with proper rights, write the JSON entry, validate, dedupe, commit, and let Vercel deploy. Includes how poster assets are sourced and licensed.
**Done when:** adding one real verified movie follows the documented workflow end to end with no invented information.

- [x] Design it (spec): `/architect content workflow`
- [x] Build it: `/develop content workflow`
  - [x] Draft the add path runbook: verification, sourcing, poster, entry, gates, PR flow (AC-1, AC-3 to AC-8)
  - [x] Prove it on one real verified movie end to end (AC-9)
  - [x] Complete edit, remove, and dead video paths plus the reusable checklist and README link (AC-1, AC-2, AC-8)

spec [0012](../specs/0012-content-workflow/index.md) · code in `docs/content-workflow.md`, `data/movies.json`

## Deferred

Out of scope for the current build pass, kept so the plan stays honest.

- **Custom domain**: connect a domain once one is available
- **Product analytics**: usage measurement, deferred until there is traffic worth measuring
- **Additional curated collections**: beyond featured, trending, and recently added, as the catalogue grows
- **Trending sophistication**: any ranking beyond the rule decided for the homepage
- **Localized UI**: the site UI stays English; movie language metadata is already in scope
- **Movie runtime display**: the schema has no runtime field; showing it needs a spec 0003 extension (from spec 0005)
- **Branded default OG image**: non movie pages share without an image until a 1200x630 brand asset exists (from spec 0010)
- **Content workflow helper script**: automate the runbook's mechanical steps (slug, ID extraction, entry scaffold) if manual additions become frequent enough to hurt (from spec 0012)

## Legend

**The decision box.** Every feature carries exactly one, the sub-task whose label ends with `(spec)`. Its wording varies (`Design it (spec)` normally, `Decide the stack (spec)` on Stack & architecture), so skills locate it by that `(spec)` suffix, never by an exact label. Every other box is an execution box and `/architect` never ticks one.

**Feature lifecycle**: the scope updates as a feature moves; each row is what it shows and who sets it:

| State                        | Set by                                                                                 | The feature shows                                                                                                                                                                          |
| ---------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `planned` · needs a decision | `/scope`                                                                               | one box: `Design it (spec): /architect <feature>`                                                                                                                                          |
| `in-progress` (designed)     | **`/architect` at spec capture**                                                       | `Design it` ticked; spec linked; `Build it: /develop <feature>` + **2 to 5 milestones**; the tier's closing boxes (Prototype: none, `/develop` closes it); any surfaced follow-up enrolled |
| `in-progress` (building)     | `/develop`                                                                             | milestone sub-boxes tick one by one; code pointer filled                                                                                                                                   |
| `done`                       | **you, when you decide it is** (any skill sets it when you say so); `/sync` reconciles | boxes you ran ticked, skipped ones marked skipped; for Prototype the closing stage is `/develop` itself                                                                                    |

- **Next step** = the first unticked box (always a command or a tracked milestone).
- **needs a decision** = run `/architect` first; otherwise straight to `/develop` (or `/audit` for standards & tooling). The tag drops once the spec is captured.
- **Atomic build tasks live in the spec's `## Build plan`, not here**: the scope carries only the milestone rollup.
- **Status** `planned` → `in-progress` → `done`, plus `existing` (pre-workflow) and `dropped` (de-scoped, kept for history).
- **Workflow tier tag** beside a heading (e.g. `· Beta`) sets that one feature's rigor above the project default; no tag inherits Prototype.
- **Prototype workflow**: after `/develop` there is nothing further; `/develop`'s own build time self check plus your eye is the verification, and `/develop` can mark the feature `done`.
- **Pointer line** (`spec <n> · code in <path>`): the spec link added by `/architect`, the code path by `/develop`.
