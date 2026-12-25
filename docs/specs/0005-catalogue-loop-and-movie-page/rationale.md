# Rationale: 0005 Catalogue loop and movie page

## Context

Scope feature 5 is the Tracer Bullet slice: prove the whole pipe works before any part of it is built fully. The scaffold already exists (specs 0001 through 0004): page shells, the `js/data/movies.js` loader, the `.movie-card` contract in `design.md`, and the catalogue validator. What is missing is every line of page logic and the first real catalogue entry.

Two content problems shaped this spec. First, the candidate video `htgQ17zgEtw` is titled "Vj junior comedy movie, 2026" on a small reupload channel, but the maintainer verified the actual content is the 1997 American film "8 Heads in a Duffel Bag". The catalogue exists precisely because YouTube titles lie, so the entry records the true title. Second, rights for the upload are unverified: it is a user upload on a channel that is not a known rights holder, so embedding it may be disabled at any time and may raise distribution questions before launch. The engineer chose to proceed with this seed anyway and record the risk; the content workflow feature owns re-verification before the site goes public.

Without this spec, `/develop` would invent the seed entry's fields, the embed failure behavior, and where the grid lives, exactly the gaps `/architect` exists to close.

## Options considered

### Option 1: Catalogue grid on index.html with a click to load facade player

`index.html` gains a Catalogue section rendering all entries through `movie-card.js`, and `movie.html` shows a poster facade that lazy loads the official IFrame API player with a designed fallback on error.

**Pros**:

- The thinnest honest slice: every layer of the pipe (JSON, card, details, embed) works end to end on real data.
- Facade plus API gives real failure detection while keeping YouTube off the page until the visitor asks for it.
- index.html is the natural home for a catalogue grid; the homepage feature extends rather than relocates it.

**Cons**:

- index.html temporarily shows a plain grid where the homepage design will later put hero and curated rows, so a little of this markup gets reworked in feature 6.
- The IFrame API path is more code than a bare iframe, roughly a hundred lines of careful state handling.

### Option 2: Dedicated temporary catalogue page

Build the grid on a separate page (for example `catalogue.html`) and leave `index.html` untouched until the homepage feature.

**Pros**:

- Keeps `index.html` pristine for the homepage design.

**Cons**:

- One more page to build and later remove or repurpose; cards would be unreachable from the site's front door during the slice.
- Delays the real "JSON to card" proof on the page visitors actually land on.

### Option 3: Direct iframe embed without a facade

Render a plain responsive `<iframe>` on page load and rely on YouTube's own in frame error display.

**Pros**:

- Simplest possible player code; no facade state and no API script.

**Cons**:

- Loads YouTube on every page view, against the product spec's lazy loading rule.
- Embed disabled or removed videos show YouTube's error inside the frame; no designed fallback, no "Watch on YouTube" escape hatch.

### Option 4: Facade with plain iframe, no API

Click swaps the facade for a `youtube-nocookie` iframe directly, skipping the IFrame API.

**Pros**:

- Keeps lazy loading with much less code than the API path.

**Cons**:

- Once the iframe is inserted, playback failures are invisible to the page; the fallback panel can never trigger after click.

## Rationale

Option 1 wins because it is the only choice that satisfies all three settled decisions at once: the grid lives where visitors already land, playback stays lazy per the product spec, and embed failures produce a designed fallback rather than YouTube's in frame error. The IFrame API is the official mechanism for error events; loading it on click keeps the performance cost at zero until it is needed. Option 4 was the runner up and lost only on post click error detection, which is the entire point of the fallback requirement. The temporary grid on `index.html` is deliberate Tracer Bullet behavior: prove the thread on the real page, then let feature 6 thicken it into the homepage.
