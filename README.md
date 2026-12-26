# V Movies

One for all of us.

A static, YouTube powered movie discovery site. Viewers browse a curated catalogue with accurate titles, posters, genres, and descriptions, and watch embedded YouTube videos without leaving the site.

## Stack

Zero build vanilla static site: HTML5, CSS3, and ES module JavaScript. No framework, no backend, no database. The movie catalogue lives in `data/movies.json` and is loaded by `js/data/movies.js`. There is no build step; files are authored and deployed exactly as written.

## Development

Requires Node.js 22.22.1+, 24.x, or 26+ (Node 23 and 25 are not supported by the current vitest release).

```sh
npm install
npm run dev
```

Then open http://localhost:3000.

Note: opening the HTML files directly in a browser breaks `fetch()` of `data/movies.json`, so the dev server is required for local development.

## Catalogue validation

`data/movies.json` is checked against the schema in `docs/specs/0003-movie-catalogue-data-model/index.md`:

```sh
npm run validate
```

The validator also runs automatically on pre commit whenever `data/movies.json` or a file under `assets/images/posters/` is staged, and blocks the commit on any error.

## Adding movies

Growing the catalogue is a documented process: pick a film, verify its YouTube upload, source facts and poster art, write the entry, and land it through the validate, SEO, and pull request gates. Follow [docs/content-workflow.md](docs/content-workflow.md) for the full runbook.

## Deployment

Vercel static hosting, zero configuration. The GitHub repository is connected to a Vercel project: every push to `main` produces a production deploy, and pushes to other branches produce preview deploys.

The flow is feature branches into `dev`, then `dev` into `main`. CI (`.github/workflows/ci.yml`) runs lint, format check, catalogue validation, tests, and a generated SEO pages drift check on every push to `main`/`dev` and every pull request.
