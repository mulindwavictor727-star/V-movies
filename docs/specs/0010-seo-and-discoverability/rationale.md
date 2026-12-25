# 0010. SEO and discoverability: rationale

## Context

V Movies is a static site with no build step and no backend (spec 0001). Every page today ships a bare `<title>` and nothing else: no meta descriptions, no canonical URLs, no Open Graph tags, no sitemap, no robots file. The catalogue renders entirely in the browser from `data/movies.json`, and each movie lives at `movie.html?slug=<slug>`, one template for every film.

Two audiences cannot see that metadata. Social crawlers (YouTube, Discord, Facebook, X) never execute JavaScript, so a shared movie link previews as a bare URL no matter what `document.title` later becomes. Search engines do render JavaScript eventually, but query string URLs on a single template give every movie the same canonical identity until the script runs, which dilutes indexing and slows discovery. The scope row for this feature names the open decision directly: how per movie metadata is delivered on a single static template.

The forces that shaped the choice: the project forbids a framework and a build pipeline; deployment is plain static files on Vercel; the catalogue is small and maintainer curated; and the content workflow feature has not landed yet, so whatever generates pages must be runnable by hand today and wrappable later.

## Options considered

### Option 1: Generate static pages per movie and per genre

A zero dependency Node script reads `movies.json` and emits one real HTML file per movie at `/movie/<slug>/` and per genre at `/genre/<name>/`, injects metadata into the hand authored pages, and writes `sitemap.xml` and `robots.txt`. Pages are committed to the repo and served as ordinary static files.

**Pros**:

- Every crawler, social bot, and no JavaScript visitor sees complete metadata and content in the raw HTML.
- Clean path URLs give each movie and genre a distinct canonical identity.
- The same script keeps sitemap and robots in sync with the catalogue automatically.
- Stays inside the spec 0001 constraints: static files, no framework, no hosted rendering.

**Cons**:

- Markup for cards and details now lives in two places (the Node template and the client renderer) and can drift.
- Introduces a generate step a maintainer must remember to run until feature 13 automates it.
- `SITE_ORIGIN` is baked at generation time, so domain changes require regeneration.

### Option 2: Keep `movie.html?slug=` and inject metadata with JavaScript

Extend the existing client renderer to set `document.title`, meta description, canonical, and Open Graph tags after `movies.json` loads.

**Pros**:

- Smallest possible change; no new files, no generator, no URL migration.
- Zero risk of markup drift between two renderers.

**Cons**:

- Social crawlers never run the script, so every shared link shows no preview, which fails the search plus social goal the engineer confirmed.
- Google eventually renders the tags but treats them as second class, and query string canonicals stay weak.
- Sitemap and robots still need hand maintenance as the catalogue grows.

### Option 3: Introduce a static site generator or build step

Adopt an SSG tool (or a Vercel edge function) that renders pages at build or request time.

**Pros**:

- Most powerful templating, partials, and ecosystem support.
- Could grow into internationalization or other dynamic needs later.

**Cons**:

- Directly contradicts the settled spec 0001 stack (no framework, no build step) for marginal gain at this catalogue size.
- Adds dependencies, configuration, and a second mental model for a site whose entire catalogue fits in one JSON file.
- Operational weight (build times, dependency updates) that a two person prototype does not need.

## Rationale

Option 1 is the only choice that satisfies both confirmed goals at once: real static metadata for social crawlers and clean canonical URLs for search. Option 2 fails the social half outright because link preview bots do not execute JavaScript, and it leaves canonicals weak even for Google. Option 3 buys power the project explicitly decided against and would cost more to operate than the problem warrants.

The generator shape (one script, committed output, `npm run seo`) was chosen over hand authoring because hand written canonicals and OG URLs need an absolute domain that does not exist yet, and a hand maintained sitemap drifts the moment a movie is added. A single `SITE_ORIGIN` constant plus deterministic generation keeps one source of truth (`movies.json`) feeding every discoverability artifact. The genre pages ride the same mechanism because the marginal cost is one more loop in the same script and the SEO surface for queries like "action movies" is real.

The known cost, duplicated markup between the Node template and `movie-card.js`, is accepted because the `design.md` card contract and `preview.html` already exist as the shared visual reference, and the catalogue is small enough that drift is caught quickly. If the catalogue grows large or the design system churns, revisiting a real SSG (Option 3) remains open; nothing in Option 1 forecloses it.
