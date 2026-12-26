# 0005. Catalogue loop and movie page

**Date**: 2026-12-25
**Status**: Accepted

## Summary

This spec wires the first real movie through the whole site: one verified entry in `data/movies.json`, a catalogue grid on the homepage that renders every entry as a movie card, and a `movie.html?slug=` details page with poster, metadata, description, a click to load YouTube player, and a related movies row. It is the walking skeleton of the product: JSON in, card out, details page, playable embed. The seed entry is the 1997 film "8 Heads in a Duffel Bag", whose YouTube upload carries a misleading title, which is exactly the problem V Movies exists to fix.

## Requirements

**User stories**:

- As a visitor, I want to see every catalogue movie as a card on the homepage so I can browse what exists.
- As a visitor, I want a movie page that shows the real title, poster, and details and lets me watch without leaving the site.
- As a visitor, I want a useful message and a way out when a video cannot play or a slug is wrong.
- As the content maintainer, I want the first entry to pass the existing validator so the add a movie contract is proven on real data.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):

- **AC-1**: `data/movies.json` contains exactly one entry for "8 Heads in a Duffel Bag" with every field required by spec 0003, the poster file exists at `assets/images/posters/8-heads-in-a-duffel-bag.jpg`, and `npm run validate` exits 0.
- **AC-2**: `index.html` renders a Catalogue section containing a `.movie-grid` with one `.movie-card` per catalogue entry in `movies.json` array order; each card is an anchor to `movie.html?slug=<slug>` showing the poster (with the spec 0004 placeholder fallback), title, and meta line.
- **AC-3**: `movie.html?slug=8-heads-in-a-duffel-bag` renders the movie title as the page `h1`, the poster, description, genres, language, translation, and year, and sets `document.title` to `<title> | V Movies`.
- **AC-4**: The player area is a 16:9 facade showing the movie poster with a labeled play control; no YouTube request is made before the visitor clicks play.
- **AC-5**: Clicking play loads the YouTube IFrame API and creates a `youtube-nocookie.com` embed for the entry's `youtubeId`; a player error or a failure to load the API replaces the player with a fallback panel offering a "Watch on YouTube" external link and a link back to the catalogue.
- **AC-6**: A "Related movies" section lists up to 6 other catalogue entries sharing at least one genre with the current movie, in catalogue array order, rendered with the same card component; the whole section is absent when no related entries exist.
- **AC-7**: `movie.html` with a missing, empty, or unknown `slug` parameter renders an in-page "movie not found" state with a link back to the catalogue, not a broken or blank page.
- **AC-8**: A catalogue fetch failure renders a "failed to load" message on both `index.html` and `movie.html`, and an empty catalogue renders an intentional empty state on `index.html`.
- **AC-9**: `npm run lint` and `npm run format:check` pass on all changed files.
- **AC-10**: `index.html` and `movie.html` each contain a `<noscript>` message telling visitors the site needs JavaScript to browse the catalogue.

## Decision

**Chosen option**: Option 1: Catalogue grid on index.html with a click to load facade player

The homepage gets a plain Catalogue grid section now (the homepage feature later replaces it with hero and curated rows), and the movie page uses a poster facade that loads the official YouTube IFrame API only after the visitor clicks play, swapping to a designed fallback panel on any embed failure.

**Implementation skills**: `vanilla-web` (`baalimago/skills`, `.agents/skills/vanilla-web/`) · `wcag-accessibility` (`mrKanoh/wcag-accessibility-skill`, `.agents/skills/wcag-accessibility/`)

## Feature design

**Data model sketch**:

No schema changes. `data/movies.json` gains its first real entry, conforming to the spec 0003 contract:

| Field           | Value                                               | Notes                                                                                                                |
| --------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `slug`          | `8-heads-in-a-duffel-bag`                           | kebab case, valid under the spec 0003 pattern (leading digit allowed)                                                |
| `title`         | `8 Heads in a Duffel Bag`                           | official spelling "Duffel"; the YouTube upload title is wrong                                                        |
| `originalTitle` | `8 Heads in a Duffel Bag`                           | repeats `title`; American film with no distinct original title                                                       |
| `description`   | drafted synopsis (see note)                         | drafted from the verified plot during design; maintainer may refine                                                  |
| `genres`        | `["Comedy"]`                                        | black comedy; "Comedy" is the only controlled genre that fits                                                        |
| `language`      | `English`                                           | per maintainer                                                                                                       |
| `translation`   | `Translated`                                        | maintainer confirmed the upload is a translated version (Luganda); `language` stays `English` as the film's language |
| `year`          | `1997`                                              | release year per Wikipedia and IMDb                                                                                  |
| `youtubeId`     | `htgQ17zgEtw`                                       | the verified upload; rights unverified, flagged in Consequences                                                      |
| `poster`        | `assets/images/posters/8-heads-in-a-duffel-bag.jpg` | the video's `hqdefault.jpg` thumbnail, downloaded during the build                                                   |
| `featured`      | `true`                                              | gives the future homepage hero a real entry                                                                          |
| `trending`      | `false`                                             | trending selection rule belongs to the homepage spec                                                                 |
| `dateAdded`     | `2026-12-25`                                        | the build date                                                                                                       |

Drafted description: "A wiseguy's duffel bag proving eight mob hits is switched with a tourist's luggage at the airport, and both men race to fix the mistake." The maintainer confirms or edits it at spec review; the product rule against invented information applies, so it stays close to the verified plot.

**State transitions** (if applicable):

Player states on `movie.html`: `facade` (poster plus play control, no network to YouTube) to `loading` (IFrame API script and player being created after click, play control disabled, "Loading player…" shown) to `playing` (embed live) or `fallback` (error panel). Any player `onError`, an `iframe_api` script load failure, or a 10 second API load timeout all land on `fallback`; there is no error code whitelist. A second click while `loading` or `playing` does nothing. Movie page states: `loading` (catalogue fetch in flight) to `ready` (entry rendered), `not-found` (missing, empty, whitespace only, or unknown slug; no case folding), or `load-error` (`hasLoadError()` true). Index grid states: `loading` to `populated`, `empty`, or `load-error`. All states are per page view; nothing persists.

**API surface**:

| Module / function                                  | Key inputs                           | Key outputs                                                                           | Key errors                                       |
| -------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `js/movie-card.js` `createMovieCard(movie)`        | a movie object from `movies.json`    | an `HTMLAnchorElement` card per the `design.md` contract, or `null` for a falsy entry | none; missing optional fields degrade gracefully |
| `js/app.js` (index page init)                      | none; reads catalogue via `getAll()` | renders `.movie-grid` or a state message                                              | load error and empty states per AC-8             |
| `js/movie-details.js` (movie page init)            | `?slug=` from `URLSearchParams`      | renders details, player, related row, or a state                                      | not-found and load-error states per AC-7/8       |
| `js/data/movies.js` `getAll()` / `getBySlug(slug)` | slug string or none                  | movie array or single movie or `null`                                                 | returns `[]` / `null` and sets `loadError`       |

`navigation.js`, `categories.js`, and `search.js` remain stubs in this slice; their pages are not part of feature 5. Every exported function in the touched modules carries JSDoc per `AGENTS.md`.

**Markup, copy, and player contract** (the pinned details `/develop` must not reinvent):

- `index.html` gains `<section class="catalogue-section" aria-labelledby="catalogue-heading">` after the existing heading and tagline, containing `<h2 id="catalogue-heading" class="type-headline-md">Catalogue</h2>`, a `<div class="movie-grid">` container, and a `<p class="state-message">` region the script fills.
- `movie.html` script renders into `#main-content` inside a `.movie-details` layout following the Stitch `movie_details_watch` mockup: player on top, then a details block with the 2:3 poster beside the meta line, `h1` title, description, and play area; then a `.movie-related` section headed by `<h2 class="type-headline-md">Related movies</h2>`.
- Details meta line format: `year · genres joined with ", " · language · translation`, segments separated by `·`, any missing segment omitted entirely (year is optional in the schema). Genres render as text in this line, not chips or links.
- Details poster uses the same fallback pattern as cards (`onerror` hides the `img`, placeholder shows), `alt` text `<title> poster`, `decoding="async"`, explicit `width`/`height` attributes.
- State copy, exact strings: index empty "No movies in the catalogue yet."; index and movie load error "The catalogue could not be loaded. Please try again later."; movie not found renders `h1` "Movie not found" plus a "Back to the catalogue" link to `index.html`; player fallback panel reads "This video can't be played here." with a "Watch on YouTube" external link (`rel="noopener"`) and a "Back to the catalogue" link.
- Player facade markup: `.movie-player` is a 16:9 box (`aspect-ratio: 16 / 9`) containing the poster `img` and a `<button class="movie-player__play" aria-label="Play <title>">` with an inline SVG play icon (no icon font). The facade button is a real button, so keyboard activation is native.
- Player implementation: on first click, dynamically append `https://www.youtube.com/iframe_api` (the API is hosted on `www.youtube.com`, not on the nocookie domain), then create `YT.Player` with `videoId` from `movie.youtubeId`, `host: 'https://www.youtube-nocookie.com'`, and vars `autoplay: 1`, `rel: 0`, `playsinline: 1`, `origin` set to `window.location.origin`. The iframe replaces the facade inside `.movie-player`.
- Fallback panel markup: `.movie-player__fallback` inside `.movie-player`, with `role="alert"`, the copy above, and both links; when it appears, focus moves to it.
- `document.title` is set to `<title> | V Movies` using the entry's `title` (nonempty per the schema).
- CSS for all of the above lives in `css/movie.css` (player, details layout, related row) and reuses existing tokens and type classes; `.state-message` styling may live in `css/components.css` beside the card styles.
- `index.html` and `movie.html` each get a `<noscript>` message inside `<main>`: "This site needs JavaScript to browse the catalogue."

**Value sourcing** (every value each action produces, computes, or displays names where it comes from):

| Action                          | Value produced / displayed                                | Source                                                                                                                  |
| ------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| render index grid               | ordered list of movies                                    | `getAll()` array order (AC-2)                                                                                           |
| render a card                   | poster src, title, meta line                              | `movie.poster`, `movie.title`, `movie.genres`/`year`/`language` per the `design.md` card contract                       |
| resolve movie page              | the movie shown                                           | `getBySlug(slug)` where `slug` comes from `URLSearchParams` on `movie.html`                                             |
| render details meta             | year, genres, language, translation                       | the entry's own fields; translation displays as part of the meta line                                                   |
| build embed and fallback link   | video id for player and "Watch on YouTube" URL            | `movie.youtubeId`, embedded as `https://www.youtube-nocookie.com/embed/<id>` and `https://www.youtube.com/watch?v=<id>` |
| choose facade artwork           | poster image in the player area                           | `movie.poster`                                                                                                          |
| pick related movies             | up to 6 entries sharing a genre, self excluded            | `getAll()` filtered by `genres` overlap, array order preserved, capped at 6                                             |
| set page title                  | `<title>` text                                            | `movie.title` plus the ` \| V Movies` suffix                                                                            |
| seed catalogue entry            | every field of the JSON entry                             | the table in Data model sketch; facts verified against Wikipedia and IMDb during design                                 |
| poster file                     | `assets/images/posters/8-heads-in-a-duffel-bag.jpg`       | `https://i.ytimg.com/vi/htgQ17zgEtw/hqdefault.jpg` downloaded during the build                                          |
| section headings and state copy | "Catalogue", "Related movies", state and fallback strings | pinned verbatim in the Markup, copy, and player contract                                                                |
| player parameters               | `autoplay`, `rel`, `playsinline`, `origin`, nocookie host | pinned verbatim in the Markup, copy, and player contract                                                                |

**Key invariants**:

- `movies.json` always validates: the seed entry passes `npm run validate` before the feature is done.
- No YouTube network request happens on `movie.html` until the visitor activates the play control.
- Every catalogue string reaches the DOM through `textContent` or DOM property assignment, never `innerHTML`, so titles and descriptions cannot inject markup.
- The fallback panel always offers at least one working path forward (external YouTube link and/or catalogue link) and receives focus when shown.
- No YouTube request of any kind happens until the play control is activated; the `iframe_api` script itself is injected on click, not on page load.
- `index.html` and `movie.html` render a `<noscript>` message so a no JavaScript visitor sees an explanation instead of an empty shell.
- The card markup matches the `design.md` contract exactly; `preview.html` and real cards stay visually identical.
- Pages degrade per spec 0001: load failure and empty catalogue produce intentional messages, never exceptions or blank regions.

**Security model**:

No user data, no authentication, no compliance scope. Catalogue content is maintainer supplied and validated at commit time (spec 0003). Rendering uses safe DOM APIs to avoid markup injection from JSON strings. The external "Watch on YouTube" link uses `rel="noopener"`. The embed uses `youtube-nocookie.com` so no YouTube cookies are set before play, and `rel=0` player parameters limit end screen recommendations. The unverified rights status of the seed upload is a content risk recorded in Consequences, not a code security issue.

**Configuration required**:

None. No new environment variables, secrets, or third party accounts; the YouTube IFrame API is loaded from Google's public `iframe_api` script only on demand.

**Critical test scenarios** (each maps to an acceptance criterion in ## Requirements):

- Happy path: one real movie travels JSON to card to details page to playable embed end to end, verifies **AC-1** through **AC-6**
- Failure case: an embed that errors after play, or a blocked `iframe_api` script, produces the fallback panel with working links, verifies **AC-5**
- Edge cases: unknown slug shows not-found, catalogue fetch failure shows the error message, empty catalogue shows the empty state, verifies **AC-7**, **AC-8**

## Build plan

Ordered for Tracer Bullet: the thinnest end to end thread first (real entry, card, details render), then the playable embed, then related content and polish.

1. Add the seed entry to `data/movies.json` exactly as tabled in Data model sketch and fetch the poster with `curl -L -o assets/images/posters/8-heads-in-a-duffel-bag.jpg https://i.ytimg.com/vi/htgQ17zgEtw/hqdefault.jpg`; confirm `npm run validate` exits 0, satisfies **AC-1**
2. Implement `createMovieCard(movie)` in `js/movie-card.js` returning an `HTMLAnchorElement` matching the `design.md` card contract (poster frame with fallback tile and `onerror` hide, title, meta line, `href` to `movie.html?slug=`), JSDoc documented, `null` for falsy input, satisfies **AC-2**
3. Add the Catalogue section markup plus `<noscript>` to `index.html` per the Markup, copy, and player contract, and implement `js/app.js` to render all entries in array order or the pinned empty and load error states, satisfies **AC-2**, **AC-8**, **AC-10**
4. Implement `js/movie-details.js`: read `?slug=` (missing, empty, whitespace, or unknown renders not-found), render the `.movie-details` layout, meta line, poster with fallback, set `document.title`, add `<noscript>` to `movie.html`, and render the load-error state, satisfies **AC-3**, **AC-7**, **AC-8**, **AC-10**
5. Build the player facade, lazy IFrame API loader (10 second timeout, double click guard), `youtube-nocookie` player creation with the pinned vars, and the `role="alert"` fallback panel with focus management, styles in `css/movie.css`, satisfies **AC-4**, **AC-5**
6. Add the Related movies section to `movie.html` rendering and `js/movie-details.js`: same genre overlap (exact match), self excluded, array order, cap 6, section absent when empty, satisfies **AC-6**
7. Run `npm run lint`, `npm run format:check`, `npm run validate`, and drive the full loop in the browser (card to details to play, plus each failure state), satisfies **AC-9**

## Consequences

**Positive**:

- The product's core promise is proven on real data: accurate title and metadata replacing YouTube's misleading upload title, end to end.
- `movie-card.js`, the loader, and the validator all get exercised by real usage, exposing contract gaps while they are cheap to fix.
- The facade player pattern established here is reused by any future embed surface.
- The homepage feature inherits a working grid and a featured entry instead of starting from zero.

**Negative / tradeoffs**:

- The seed video's rights are unverified: the upload is on a small channel that is not a known rights holder, embedding may be disabled without notice, and distributing the film may raise rights questions. The site cannot launch publicly with this entry unverified; the content workflow feature must re-check before launch.
- `index.html` gets a plain grid that feature 6 will partially rework into hero and curated rows.
- The IFrame API adds a third party script (loaded only on click) and roughly a hundred lines of state handling compared to a bare iframe.
- The poster is a YouTube video thumbnail, not official poster art; it satisfies the asset contract but is a placeholder quality asset until the content workflow supplies real art.
- The schema has no runtime field, so the mockup's "2h 08m" meta cannot be shown without a spec 0003 change; deferred.

**Neutral**:

- `translation` is recorded as `Translated` per the maintainer (the upload is a Luganda translation of the English language film); flagged for confirmation at spec review.
- `navigation.js`, `categories.js`, and `search.js` stay stubs; their nav links already work as plain anchors.
- Client side rendering means the details page is an empty shell without JavaScript; the `<noscript>` messages explain this, and SEO consequences remain with feature 10.
- A Content Security Policy is not defined here; it is a hosting concern that belongs to the deployment feature.

## Follow-up

- [ ] Re-verify distribution rights for `htgQ17zgEtw` before any public launch; replace the entry if embedding is disabled or rights cannot be confirmed. Owner: content workflow feature (scope 13).
- [ ] Confirm the seed entry's `translation` value (`Translated` recorded) and refine the drafted description at spec review.
- [ ] Source an official poster for "8 Heads in a Duffel Bag" and replace the YouTube thumbnail when the content workflow defines poster sourcing.
- [ ] Feature 6 (homepage) should reuse `createMovieCard` and decide how the temporary Catalogue grid relates to the featured hero and curated rows.
- [ ] If runtime display is wanted on movie pages, extend the spec 0003 schema and validator together.
- [ ] Define a Content Security Policy (notably allowing the YouTube iframe and `iframe_api` script) when the deployment feature (scope 12) sets hosting headers.

## Rationale

Reasoning, options considered, and sources: see [rationale.md](rationale.md).
