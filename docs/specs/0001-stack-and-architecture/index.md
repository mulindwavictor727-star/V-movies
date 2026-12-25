# 0001 · Stack and architecture

**Date**: 2026-12-25
**Status**: Accepted

## Summary

V Movies is a static website: plain HTML, CSS, and JavaScript with no framework and no backend. This spec records the stack and the project layout so every later feature builds on the same conventions. The movie catalogue lives in one JSON file, loaded once by a shared JavaScript module, and every movie page is a single template that reads its slug from the URL. There is no build step; files are authored and deployed exactly as written.

## Decision

**Chosen option**: Option 1: Zero build vanilla static site

Ship authored HTML, CSS, and ES module JavaScript with no build step. `npm` scripts exist only to run the dev server, and `package.json` carries `serve` as its single dev dependency until feature 2 adds lint and format.

## Proposed stack

| Layer            | Choice                                                                                                                                                    | Reason                                                                                                                               |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Language         | HTML5, CSS3, vanilla JavaScript (ES6+ modules)                                                                                                            | Fixed by the product spec; no framework needed for this size of site                                                                 |
| Framework        | None                                                                                                                                                      | Product spec forbids frameworks; hand written modules are sufficient                                                                 |
| Content / data   | `data/movies.json`, a flat array of movie objects                                                                                                         | Product spec fixes JSON as the catalogue; the exact schema is decided by the data model feature                                      |
| Rendering        | Client side rendering from one shared data module                                                                                                         | Matches the spec; SEO consequences are deferred to the SEO feature                                                                   |
| Build tooling    | None                                                                                                                                                      | No bundler or transpiler; files deploy exactly as authored                                                                           |
| Dev server       | `serve` via npm scripts (`npm run dev`, `npm start`), running `serve . --no-clipboard` on the default port 3000                                           | Serves the directory over HTTP so `fetch('data/movies.json')` works; no SPA fallback so `.html` URLs and `404.html` behave correctly |
| Package manifest | Minimal `package.json` (`name`, `version`, `private`, `description`, `engines: node >=18`, the two scripts, `serve` `^14.2.1` as the only dev dependency) | Keeps the scaffold honest; feature 2 adds lint and format to the same file                                                           |
| Version control  | Git locally now, GitHub remote added by the deployment feature                                                                                            | Product spec fixes GitHub; `git init` and an initial commit happen in the scaffold                                                   |
| Hosting          | Vercel static hosting, zero configuration                                                                                                                 | Product spec fixes Vercel; it auto detects static sites, so no `vercel.json` is needed                                               |
| Observability    | None                                                                                                                                                      | Static public site with no user data; analytics is explicitly deferred in the scope                                                  |

## Structure and conventions

Directory layout, adopted from the product spec:

```text
v-movies/
├── index.html
├── movie.html
├── categories.html
├── search.html
├── about.html
├── 404.html
├── assets/
│   ├── images/        (posters/, banners/, branding/)
│   ├── icons/
│   └── fonts/
├── css/
│   ├── style.css          (tokens and base styles)
│   ├── components.css     (cards, navigation, shared components)
│   ├── movie.css          (movie details page)
│   └── responsive.css     (breakpoints)
├── js/
│   ├── data/movies.js     (catalogue loader, the only fetch of movies.json)
│   ├── movie-card.js      (reusable card renderer)
│   ├── navigation.js      (shared nav behavior)
│   ├── movie-details.js   (movie.html logic)
│   ├── categories.js
│   ├── search.js
│   └── app.js             (homepage logic)
├── data/
│   └── movies.json
├── package.json
├── .gitignore
└── README.md
```

Module and URL conventions:

- `js/data/movies.js` is the single module that fetches `data/movies.json`, caches the parsed array in memory, and exposes `getAll()`, `getBySlug(slug)`, and `search(query)`. Every page imports it; nothing else fetches the JSON. The module catches network and parse failures, exposes a `loadError` flag, and the accessors return empty results on failure so pages can show a catalogue failed to load message. Matching rules for `search()` are refined by the search feature.
- All JavaScript is ES modules loaded with `<script type="module">` and imported with relative paths; classic scripts and shared globals are not used. Target browsers are those with native ES module support; no polyfills.
- Movie pages use `movie.html?slug=<slug>`; `movie-details.js` reads the slug with `URLSearchParams`. A missing, empty, or unknown slug renders an in page movie not found state. `404.html` is authored in the scaffold and covers truly missing URLs (Vercel serves it automatically); it is a distinct case from the in page not found state.
- `getBySlug` matches exactly and returns the first match on duplicates; slug format and uniqueness rules belong to the data model feature.
- `data/movies.json` ships as `[]`. The product spec forbids invented entries, and the first real movie arrives with the catalogue loop feature. All asset paths stored in the JSON use forward slashes on every OS.
- Pages handle the empty catalogue gracefully: list sections render a simple empty state message rather than breaking. About renders its static content regardless of catalogue state.
- `package.json` scripts: `dev` and `start` both run `serve . --no-clipboard` (current stable v14 line, `^14.2.1` pinned as a dev dependency, default port 3000). No `build` script exists because there is no build. `type: module` is not set; no Node side JavaScript runs.
- Scaffold file contents: each HTML page is minimal HTML5 boilerplate (`<title>`, `charset`, `viewport`, a placeholder heading) plus the shared stylesheet links and module script tag. CSS files start empty except `style.css`, which gets a basic reset. JS page modules start as stubs; `js/data/movies.js` gets the loader skeleton. `404.html` is a minimal page linking home with the tagline.
- `.gitignore` covers `node_modules/`, `.DS_Store`, `*.log`, `.vscode/`, `.idea/`, `*.swp`, `*~`. `.gitattributes` sets `* text=auto eol=lf` so Windows checkouts keep LF endings. All files are UTF-8.
- `README.md` documents what the site is, `npm install`, `npm run dev` (noting that opening HTML files directly breaks `fetch()` of the JSON, so the dev server is required), and a one line note on the zero build architecture.
- Scaffold ends with `git init` and one initial commit (message: "Initial scaffold: zero build static site structure"). Git author identity is never configured by the scaffold; if it is unset the commit fails and the engineer configures it. The GitHub remote stays with the deployment feature.
- New files use kebab-case names; pages keep the names fixed by the product spec. Browser support is native ES modules only, no polyfills.

## Consequences

**Positive**:

- Every feature builds against one layout and one data access pattern; the Tracer Bullet slice can go JSON to card to player without restructuring.
- Zero build means zero build failures in CI and on Vercel; deploys are a push.
- The only dependency (`serve`, dev only) is small, boring, and well understood.

**Negative / tradeoffs**:

- No minification or bundling; pages ship whatever CSS and JS is authored until the performance feature measures a real problem.
- Every page downloads and parses the full `movies.json`; fine at catalogue scale, but a very large catalogue would need splitting or a build step later.
- Client side rendering means crawlers see an empty shell until the SEO feature decides whether prerendering is needed.

**Neutral**:

- Lint and format land in feature 2 on this same `package.json`; nothing here blocks that.
- The JSON schema is deliberately undecided here; `data/movies.json` is just `[]` until the data model feature defines it.
- If SEO later requires per movie URLs or prerendered metadata, the zero build decision may be revisited; that is feature 10's call, not this spec's.

## Follow-up

- [ ] Agent skills and MCP discovery for `serve` and Vercel was declined on 2026-12-25; record the decline in the `Declined:` line of `AGENTS.md` when `/audit` or `/sync` writes it.
- [ ] If the catalogue grows large enough that shipping all of `movies.json` to every page hurts load times, revisit data splitting or a build step during the responsive and performance feature.
- [ ] The SEO feature may revisit client side rendering versus prerendered pages; this spec does not pre-decide that.
