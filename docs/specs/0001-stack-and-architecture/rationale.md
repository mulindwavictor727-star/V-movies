# 0001 · Stack and architecture: rationale

## Context

The product spec (`# V MOVIES.md`) already fixes the hard constraints: static site, no backend, no database, no authentication, a JSON catalogue, YouTube embeds, GitHub for source control, and Vercel for hosting. What it leaves open is everything a build needs to be consistent: where files live, how the catalogue is fetched and shared between pages, how `movie.html` resolves a slug, what tooling the scaffold carries, and how local development serves the site so that `fetch()` of the JSON works.

The project is greenfield (no source files yet). The scope runs the Prototype workflow with this feature at Beta rigor and Tracer Bullet build approach, meaning the scaffold should prove the whole pipe (JSON to card to details page) before any part is built fully. Without a recorded decision, each of the thirteen scope features would invent its own layout and module style, and the first real slice would pay for that inconsistency. Lint, format, the JSON schema, the design system, and SEO each have their own later features, so this spec deliberately stops at structure and tooling.

## Options considered

### Option 1: Zero build vanilla static site

Author HTML, CSS, and ES module JavaScript directly and serve the files as written. Vercel deploys the directory untouched; `npm` exists only to run a local dev server and, later, lint and format.

**Pros**:

- Zero runtime dependencies and no build that can fail; every file is readable as shipped.
- Matches the product spec constraints exactly (no framework, no backend, minimal infrastructure).
- ES modules are native in browsers, so `import`/`export` works with no transpiler.

**Cons**:

- No minification or bundling; payloads are whatever is authored.
- Small shared helpers can be duplicated across pages until the shared module layer grows.

### Option 2: Minimal bundler (esbuild or similar)

Same static output, but a build step bundles and minifies JavaScript and CSS before deploy.

**Pros**:

- Smaller payloads and flexible import ergonomics.
- A build step could later host prerendering or asset optimization.

**Cons**:

- Adds a dependency and a build that can break; the gain is marginal for a small catalogue site.
- Prerendering for SEO is already deferred to its own feature, so paying for a build now buys little.

### Option 3: Static site generator (Astro, Eleventy, similar)

Generate pages at build time from the JSON catalogue, including per movie URLs and metadata.

**Pros**:

- Per movie URLs and correct metadata without client side JavaScript; strong SEO out of the box.
- Content collections give structure to the catalogue for free.

**Cons**:

- Heavier tooling and a templating layer the product spec explicitly excluded ("no unnecessary frameworks").
- The SEO feature will decide whether prerendering is needed; choosing a generator now preempts that decision with a bigger commitment than required.

## Rationale

The product spec's constraints (static site, no backend, no framework, JSON catalogue, Vercel hosting) point at the smallest possible toolchain, and the site is a catalogue of tens to hundreds of movies, not an application with complex client state. A bundler or generator would add a dependency and a build failure mode to solve problems this site does not have yet; payload size and SEO prerendering are real concerns but belong to the performance and SEO features, which can revisit this decision with measurements instead of guesses. ES modules give the import structure a framework would have provided, natively and for free. `serve` is the boring choice for local development: it exists because `fetch()` of `movies.json` fails on `file://`, it is a single well known package, and running it without SPA fallback keeps multi page `.html` URLs and `404.html` behaving like production Vercel.
