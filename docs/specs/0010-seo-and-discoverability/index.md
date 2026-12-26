# 0010. SEO and discoverability

**Date**: 2026-12-26
**Status**: In Progress

## Summary

Every public page gets real search and social metadata baked into static HTML: unique titles, meta descriptions, canonical URLs, Open Graph and Twitter card tags, and Movie structured data on film pages. A small Node script generates one static page per movie at `/movie/<slug>/` and one per genre at `/genre/<name>/`, refreshes the metadata block on the hand authored pages, and writes `sitemap.xml` plus `robots.txt`. The old `movie.html?slug=` address redirects to the new clean URL. Nothing here needs a framework or a build pipeline; the generator is one zero dependency script run with `npm run seo`.

## Requirements

**User stories**:

- As a visitor finding the site through Google, I want each movie to have its own indexable page with its real title and description so the right film appears in results.
- As a visitor who shares a movie link on YouTube, Discord, or social media, I want the shared card to show the poster, title, and description so the link is worth clicking.
- As a visitor browsing with JavaScript off or a slow connection, I want movie and genre pages to show real content, not an empty shell waiting on a script.
- As the content maintainer, I want `sitemap.xml` and `robots.txt` to stay correct automatically as the catalogue grows, without hand editing them per movie.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):

- **AC-1**: Every indexable page (`index.html`, `about.html`, `categories.html`, `search.html`, each `/movie/<slug>/`, each `/genre/<name>/`) serves a unique `<title>` and a `<meta name="description">` in the raw HTML, visible without executing JavaScript.
- **AC-2**: Every indexable page carries `<link rel="canonical">` with an absolute URL under `SITE_ORIGIN`; movie canonicals use `/movie/<slug>/` and genre canonicals use `/genre/<name>/`.
- **AC-3**: Each `/movie/<slug>/` page carries Open Graph tags (`og:type`, `og:title`, `og:description`, `og:url`, `og:image` as an absolute poster URL, `og:image:alt`) and `twitter:card` set to `summary_large_image`, all present in the raw HTML so social crawlers see them without JavaScript.
- **AC-4**: Each `/movie/<slug>/` page embeds a JSON-LD `Movie` object with `name`, `description`, `image`, `genre`, `datePublished`, and `sameAs` pointing at the YouTube watch URL for the entry's `youtubeId`.
- **AC-5**: Each `/movie/<slug>/` page renders the full details as static markup: `h1` title, the meta line (year, genres, language, translation), description, poster image with `alt` text `<title> poster`, and a related movies row matching the spec 0005 rules (same genre overlap, self excluded, array order, cap 6, section absent when empty).
- **AC-6**: The play control on a generated movie page still loads the YouTube `youtube-nocookie.com` embed only after click, with the same fallback panel on failure; no YouTube request happens before activation.
- **AC-7**: `movie.html?slug=<valid slug>` redirects to `/movie/<slug>/`; a missing or unknown slug lands on the 404 page.
- **AC-8**: Every distinct genre in the catalogue has a `/genre/<name>/` page (lowercase slug form) with its own title, meta description, canonical, Open Graph tags, and that genre's movies rendered as static cards; an unknown genre URL returns the 404 page.
- **AC-9**: `sitemap.xml` lists exactly the canonical indexable URLs (home, about, categories, search, every movie, every genre) with `lastmod` taken from each movie's `dateAdded`; `robots.txt` allows all crawlers, disallows `/preview.html`, and references the sitemap URL. `preview.html` and `404.html` carry `<meta name="robots" content="noindex">`.
- **AC-10**: All internal links (movie cards, hero actions, related movies, genre tiles, search results) point to the clean `/movie/<slug>/` and `/genre/<name>/` URLs; no `movie.html?slug=` or `categories.html?genre=` links remain outside the redirect pages themselves.
- **AC-11**: `npm run seo` regenerates every output deterministically (same catalogue produces byte identical files), removes stale generated pages for deleted movies or genres, and `npm run lint`, `npm run format:check`, and `npm run validate` all pass with generated files committed to the repo.

## Decision

**Chosen option**: Option 1: Generate static pages per movie and per genre with a zero dependency Node script

One script owns all discoverability output: it generates `/movie/<slug>/index.html` and `/genre/<name>/index.html` as fully static pages, injects a managed metadata block into the hand authored pages, and writes `sitemap.xml` and `robots.txt`. Movie metadata is derived entirely from existing `movies.json` fields; `SITE_ORIGIN` is a single constant in the script, updated when the production domain lands.

**Implementation skills**: `vanilla-web` (`baalimago/skills`, `.agents/skills/vanilla-web/`) · `wcag-accessibility` (`mrKanoh/wcag-accessibility-skill`, `.agents/skills/wcag-accessibility/`)

## Feature design

**Data model sketch**:

No schema changes to `data/movies.json`; spec 0003 stands unamended. Every SEO value derives from existing fields:

| Output value                           | Source                                                                                                                                                                      |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Movie `<title>`                        | `title` + ` \| V Movies` suffix                                                                                                                                             |
| Movie meta description                 | `description` truncated to 160 characters at a word boundary; fallback `Watch <title> (<year>) on V Movies.` when description is absent or empty                            |
| Movie canonical, `og:url`              | `SITE_ORIGIN` + `/movie/<slug>/`                                                                                                                                            |
| `og:image`, JSON-LD `image`            | `SITE_ORIGIN` + `poster` path (absolute URL)                                                                                                                                |
| `og:image:alt`                         | `<title> poster`                                                                                                                                                            |
| JSON-LD `name`, `description`, `genre` | `title`, truncated description, `genres` array                                                                                                                              |
| JSON-LD `datePublished`                | `year` as a string                                                                                                                                                          |
| JSON-LD `sameAs`                       | `https://www.youtube.com/watch?v=<youtubeId>`                                                                                                                               |
| Genre page slug                        | genre name lowercased with the spec 0003 kebab pattern `^[a-z0-9]+(-[a-z0-9]+)*$` (non alphanumeric runs become `-`); the script exits nonzero on a slug collision          |
| Genre display name                     | the genre string exactly as it appears in `movies.json` (the controlled vocabulary keeps casing consistent)                                                                 |
| Genre `<title>`                        | `<Genre> Movies \| V Movies` using the display name                                                                                                                         |
| Genre meta description                 | `Browse <genre> movies on V Movies. <n> titles in the catalogue.` with `n` the count of movies carrying that genre                                                          |
| Static page `<title>` and description  | the page config table inside `scripts/generate-seo.mjs`, values below                                                                                                       |
| Static page canonical                  | `SITE_ORIGIN` + the page's real filename (`/`, `/about.html`, `/categories.html`, `/search.html`, `/404.html`, `/preview.html`)                                             |
| Sitemap `lastmod` for movie URLs       | `dateAdded` used as is in `YYYY-MM-DD` form; static pages carry no `lastmod`; `changefreq` and `priority` are omitted on every entry                                        |
| Sitemap membership and order           | fixed list: `/`, `/about.html`, `/categories.html`, `/search.html`, all `/movie/<slug>/`, all `/genre/<name>/`; `<url>` entries sorted by `<loc>` for byte identical output |

**State transitions** (if applicable):

None at runtime. The generator is a batch process: read `movies.json`, wipe and rewrite the `movie/` and `genre/` output directories, rewrite the managed metadata blocks in the static pages, write `sitemap.xml` and `robots.txt`. A missing or invalid catalogue fails the script with a nonzero exit, matching the validator's contract.

**API surface**:

| Module / function                                                | Key inputs                                                         | Key outputs                                                                                                                                | Key errors                                                                            |
| ---------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `scripts/generate-seo.mjs` (npm script `seo`)                    | `data/movies.json`, the page config table, `SITE_ORIGIN`           | `movie/<slug>/index.html` per entry, `genre/<name>/index.html` per genre, managed meta blocks in static pages, `sitemap.xml`, `robots.txt` | nonzero exit on unreadable or invalid JSON, missing `SITE_ORIGIN`, or empty catalogue |
| `js/movie-player.js` (new, extracted from `js/movie-details.js`) | `data-youtube-id` and `data-title` attributes on the player facade | click to load YouTube embed or fallback panel                                                                                              | API load failure or 10 second timeout shows the fallback panel                        |
| `movie.html`                                                     | `?slug=` query                                                     | HTTP redirect to `/movie/<slug>/` or the 404 page                                                                                          | unknown slug redirects to a URL that does not exist, so the host serves `404.html`    |
| `categories.html`                                                | `?genre=` query                                                    | HTTP redirect to `/genre/<name>/` or the 404 page                                                                                          | same mechanism as movie redirects                                                     |

**Markup, copy, and metadata contract** (the pinned details `/develop` must not reinvent):

- `SITE_ORIGIN` is a single `const` at the top of `scripts/generate-seo.mjs`, holding the production origin with no trailing slash (for example `https://v-movies.example`). It is updated once when feature 12 lands the real domain; until then it holds the best known production or preview origin and every generated absolute URL derives from it.
- The generator writes a managed metadata block into each static page between `<!-- seo:start -->` and `<!-- seo:end -->` markers placed inside `<head>`: `<title>`, `<meta name="description">`, `<link rel="canonical">`, the full Open Graph and Twitter tag set, and (for `preview.html` and `404.html`) `<meta name="robots" content="noindex">`. Pages keep their hand authored `<h1>` and body untouched. If the markers are absent the script inserts the block right after the existing `<title>`; if present it replaces everything between the markers, so hand edits inside the block are discarded on regeneration. Each static page's SEO fields live in a page config table inside the script, one row per page, with these values:

  | Page              | Title                           | Meta description                                                                                     |
  | ----------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------- |
  | `index.html`      | `V Movies`                      | `Browse a curated catalogue of films with accurate titles, posters, and details. Watch on the site.` |
  | `about.html`      | `About \| V Movies`             | `What V Movies is, why it exists, and what to expect when you browse the catalogue.`                 |
  | `categories.html` | `Genres \| V Movies`            | `Browse the V Movies catalogue by genre and find films to watch.`                                    |
  | `search.html`     | `Search \| V Movies`            | `Search the V Movies catalogue by title, genre, and language.`                                       |
  | `404.html`        | `Page Not Found \| V Movies`    | `This page does not exist. Head back to the V Movies catalogue.`                                     |
  | `preview.html`    | `Component Preview \| V Movies` | `Internal component preview for the V Movies design system.`                                         |

- Open Graph set per page: `og:type` (`video.movie` on movie pages, `website` elsewhere), `og:site_name` = `V Movies`, `og:title`, `og:description`, `og:url` (the canonical), `og:image` and `og:image:alt` on movie pages only (static pages omit `og:image` until a branded default asset exists), `twitter:card` = `summary_large_image` on movie pages and `summary` elsewhere. `twitter:site` and `twitter:creator` are omitted; the project has no social handle.
- JSON-LD on movie pages only: a `<script type="application/ld+json">` block, `@context` `https://schema.org`, `@type` `Movie`, fields per the Data model sketch table. Values are serialized with `JSON.stringify` and `<` is escaped as `<` inside the JSON so a `</script>` sequence in catalogue text cannot break out of the script element.
- Generated movie and genre pages use this skeleton: `<!doctype html>`, `<html lang="en">`, charset and viewport meta, the managed metadata block, stylesheets, the skip link, the standard header nav (no `aria-current` on movie or genre pages since no main nav item matches), the page content, the standard footer, and the relevant module scripts. Movie pages load `css/style.css`, `css/components.css`, `css/movie.css`, `css/responsive.css` plus `js/navigation.js` and `js/movie-player.js`; genre pages load `css/style.css`, `css/components.css`, `css/categories.css`, `css/responsive.css` plus `js/navigation.js` only (their content is fully static, no script needed).
- Generated movie pages contain no catalogue fetch: all content is static markup. The only runtime script is `js/movie-player.js`, which reads `data-youtube-id` and `data-title` attributes baked onto the `.movie-player` facade element by the generator (sourced from `youtubeId` and `title`), injects the IFrame API on first click, and shows the existing fallback panel copy ("This video can't be played here." plus "Watch on YouTube" and "Back to the catalogue" links) on failure or the 10 second timeout. A `<noscript>` note inside the player section reads "JavaScript is required to play videos." since the content itself needs no script.
- The details meta line format is `year · genres joined with ", " · language · translation`, segments separated by `·`, any missing segment omitted entirely, matching spec 0005.
- `movie.html` shrinks to a redirect page: a tiny inline script reads `?slug=`, trims it, and on a nonempty value sets `location.replace` to `/movie/` plus `encodeURIComponent(slug)` plus `/`; an empty or whitespace only slug goes to `/404.html`. `categories.html` gets the same treatment for `?genre=` mapping through the same slugify rule to `/genre/<name>/`. Slug matching is exact with no case folding, matching the spec 0005 rule. Both keep working with JavaScript off via a plain link fallback inside a `<noscript>` block.
- The canonical URL form is the trailing slash directory URL (`/movie/<slug>/`). `serve` and Vercel both resolve directory `index.html` files and redirect non trailing slash requests to the canonical form; the build check verifies this on the dev server.
- `js/movie-details.js` is retired once redirects land: `movie-card.js` `href` becomes `/movie/<slug>/`, `homepage.js` hero links become `/movie/<slug>/`, genre tile links in `categories.js` become `/genre/<name>/`, and the two example card links in `preview.html` are updated to clean URLs. Related movie cards baked into generated movie pages also link to `/movie/<slug>/`, so no `movie.html?slug=` links remain outside the redirect pages themselves.
- `sitemap.xml` is generated with one `<url>` per canonical page, `<loc>` absolute under `SITE_ORIGIN`, `<lastmod>` only on movie URLs in `YYYY-MM-DD` form, no `changefreq` or `priority`, entries sorted by `<loc>`. `robots.txt` contains `User-agent: *`, `Allow: /`, `Disallow: /preview.html` (the `/preview.html/` variant 404s on the host anyway since no such directory exists), and `Sitemap: <SITE_ORIGIN>/sitemap.xml`.
- Alt text convention is unchanged and verified: every poster `img` uses `<title> poster`; decorative elements stay `aria-hidden`.

**Value sourcing** (every value each action produces, computes, or displays names where it comes from):

| Action                                    | Value produced / displayed                           | Source                                                                                                                                |
| ----------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| generate movie page head                  | title, meta description, canonical, OG, Twitter tags | `title`, `description`, `slug`, `poster`, `youtubeId` per the Data model sketch table; `SITE_ORIGIN` const                            |
| generate movie page body                  | h1, meta line, description, poster, related movies   | same entry fields; related set computed by the spec 0005 genre overlap rule over `getAll` equivalent ordering (catalogue array order) |
| generate JSON-LD                          | Movie object fields                                  | `title`, truncated `description`, absolute `poster` URL, `genres`, `year`, `youtubeId` watch URL                                      |
| generate genre page                       | slug, title, description, movie card list            | distinct `genres` values across the catalogue; per genre the entries whose `genres` contain it, in catalogue array order              |
| inject static page meta                   | title, description, canonical, OG set per page       | the page config table inside `scripts/generate-seo.mjs`; canonical path from the page's own filename                                  |
| write sitemap                             | URL list and lastmod                                 | canonical URL set derived from catalogue plus the fixed static page list; `dateAdded` per movie                                       |
| write robots.txt                          | allow/disallow rules and sitemap line                | fixed rules plus `SITE_ORIGIN`                                                                                                        |
| redirect `movie.html` / `categories.html` | target URL                                           | `?slug=` or `?genre=` query param, slugified for genre                                                                                |
| play control on generated page            | embed video id, fallback links                       | `data-youtube-id` baked by the generator from `youtubeId`; watch URL `https://www.youtube.com/watch?v=<id>`                           |

**Key invariants**:

- Every absolute URL in generated output derives from the single `SITE_ORIGIN` constant; no other file hardcodes a domain.
- Generated output is deterministic: same `movies.json` plus same script produces byte identical files, so diffs in generated files mean the catalogue or template changed.
- The generator wipes `movie/` and `genre/` before writing, so deleting a catalogue entry removes its pages on the next run; it never deletes hand authored files.
- Metadata is always present in raw HTML; no crawler or social bot needs JavaScript to see title, description, canonical, OG, or JSON-LD.
- `movies.json` remains the single source of truth; the generator reads it and never writes to it, and spec 0003 validation still gates every commit.
- Every catalogue string reaches generated markup through HTML escaping, matching the spec 0005 rule that catalogue text cannot inject markup.
- The set of indexable URLs is exactly the sitemap set: preview, 404, redirect pages, and all query param states are excluded.
- Genre slugs are unique: if two genre names slugify to the same URL the script exits nonzero rather than silently merging them.

**Security model**:

No user data, no authentication, no compliance scope. All generated content is maintainer supplied catalogue data already validated at commit time (spec 0003). The generator HTML escapes every interpolated string. `robots.txt` exposes nothing sensitive (the site is fully public). The YouTube embed keeps the spec 0005 protections: `youtube-nocookie.com` host, `rel=0`, click to load only.

**Configuration required**:

- `SITE_ORIGIN`: a `const` inside `scripts/generate-seo.mjs` (not an environment variable, since output is committed static files). Holds the production origin with no trailing slash; updated when feature 12 deploys the real domain. No secrets, no third party accounts.

**Critical test scenarios** (each maps to an acceptance criterion in ## Requirements):

- Happy path: `npm run seo` on the current catalogue produces a `/movie/8-heads-in-a-duffel-bag/` page whose raw HTML contains the real title, truncated description, canonical, OG tags with absolute poster URL, and valid JSON-LD; the page renders fully with JavaScript disabled except the player, verifies **AC-1** through **AC-6**
- Link integrity: every card, hero action, related row, and genre tile resolves to a clean URL that serves a real page, verifies **AC-7**, **AC-8**, **AC-10**
- Failure case: `movie.html?slug=not-a-movie` lands on the 404 page and the URL is absent from the sitemap, verifies **AC-7**, **AC-9**
- Regression: removing an entry from `movies.json` and rerunning `npm run seo` deletes its generated pages and sitemap entry, verifies **AC-11**

## Build plan

Ordered for Tracer Bullet: one movie page travels template to static HTML to verified metadata first, then the surface thickens to all movies, genres, static pages, and the redirect cutover.

1. Create `scripts/generate-seo.mjs` with the `SITE_ORIGIN` const, `movies.json` loading, the static page config table, and managed `<!-- seo:start -->`/`<!-- seo:end -->` block injection for `index.html`, `about.html`, `categories.html`, `search.html`, `404.html`, and `preview.html` (including `noindex` on the last two), plus the `seo` npm script, satisfies **AC-1**, **AC-2**, **AC-9**
2. Add movie page generation to the script: `/movie/<slug>/index.html` per entry with the full static body (meta line, h1, description, poster, related movies per the spec 0005 rule) and complete head metadata (title, description, canonical, OG set, JSON-LD), satisfies **AC-1** through **AC-5**
3. Extract the click to load player from `js/movie-details.js` into `js/movie-player.js` driven by `data-youtube-id`/`data-title` attributes, wire it into generated movie pages, and confirm the facade, fallback panel, and 10 second timeout behave per spec 0005, satisfies **AC-6**
4. Convert `movie.html` to the `?slug=` redirect page and retire the client rendering path in `js/movie-details.js`; update `js/movie-card.js`, `js/homepage.js`, and `preview.html` links to `/movie/<slug>/`, satisfies **AC-7**, **AC-10**
5. Add genre page generation (`/genre/<name>/index.html` per distinct genre with static cards) and convert `categories.html?genre=` to a redirect plus `/genre/<name>/` tile links in `categories.js`, satisfies **AC-8**, **AC-10**
6. Generate `sitemap.xml` (canonical set only, `lastmod` from `dateAdded`) and `robots.txt` (allow all, disallow `/preview.html`, sitemap line), satisfies **AC-9**
7. Run `npm run seo`, `npm run lint`, `npm run format:check`, and `npm run validate`; verify in a browser and by viewing raw HTML that metadata needs no JavaScript, generated files are committed, and a catalogue removal regenerates cleanly, satisfies **AC-1** through **AC-11**

## Consequences

**Positive**:

- Every movie and genre gets a real indexable URL with complete metadata in raw HTML, so Google, social crawlers, and no JavaScript visitors all see the same content.
- `sitemap.xml` and `robots.txt` can never drift from the catalogue because the same script generates them from `movies.json`.
- The stack stays exactly as spec 0001 fixed it: static files, no framework, no hosted rendering; the only addition is one zero dependency Node script matching the existing `scripts/` validator pattern.
- Clean URLs (`/movie/<slug>/`) are better for sharing, readability, and ranking than query string addresses.

**Negative / tradeoffs**:

- Card and details markup now exists in two renderers (the Node generator template and the client side `movie-card.js`/design system); they must be kept visually identical by the `design.md` contract, and drift is caught by eye and `preview.html`, not automatically.
- `SITE_ORIGIN` is a manual constant: generated absolute URLs are wrong until it is set to the real domain at deploy time, and changing the domain later requires rerunning `npm run seo` and committing the diff.
- Generated files are committed, so catalogue changes produce larger diffs and a maintainer must remember to run `npm run seo` (the content workflow feature owns making that automatic).
- Genre and movie pages are baked at generation time, so a catalogue update is invisible until someone regenerates; there is no on demand rendering.

**Neutral**:

- `js/movie-details.js` is retired and replaced by the smaller `js/movie-player.js`; the spec 0005 not found and load error states move to server level 404 handling.
- Static pages gain no `og:image` until a branded default asset is produced; only movie pages carry share images today.
- Search result pages remain client rendered and rely on the self canonical plus sitemap exclusion for de indexing, which is standard but not a hard guarantee.

## Follow-up

- [ ] Set `SITE_ORIGIN` to the real production domain when feature 12 (deployment pipeline) lands, then rerun `npm run seo` and commit the regenerated files
- [ ] Wire `npm run seo` into the add a movie workflow in feature 13 (content workflow) so generated pages cannot be forgotten; consider a lint-staged hook that runs it when `data/movies.json` changes to shrink the stale output window
- [ ] Consider a branded default `og:image` (1200x630) for non movie pages; today only movie pages carry share images
- [ ] `categories.html?genre=` and `movie.html?slug=` redirect pages are the only query param surfaces left; revisit if clean URL handling ever moves server side

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
