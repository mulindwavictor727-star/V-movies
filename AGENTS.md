# V Movies

## Stack

- **Language / Runtime**: HTML5, CSS3, vanilla JavaScript ES6+ modules (`<script type="module">`, relative imports). JSDoc types on shared module exports. No framework, no build step, no polyfills.
- **Key dependencies**: none at runtime; dev only: `serve` ^14.2.1 (runs `serve . --no-clipboard` on port 3000), `eslint` + `@eslint/js` + `globals` (lint), `prettier` (format), `husky` + `lint-staged` (pre commit)
- **Package manager**: npm
- **Data**: `data/movies.json`, fetched once by `js/data/movies.js`, the only module that touches the JSON. `getSortedByDateAdded()` is the shared newest first order (hero fallback, Recently Added, homepage grid); `getFeaturedRotation()` feeds the hourly rotating homepage hero.

## Build approach

Tracer Bullet: prove the whole pipe works before building any part of it fully; each slice thickens one strand of a working thread.

## Commands

```bash
# Install
npm install

# Dev server (required: fetch() of movies.json breaks on file://)
npm run dev

# Lint (ESLint flat config, eslint:recommended, browser globals)
npm run lint

# Format (Prettier; --check for CI style verification)
npm run format
npm run format:check

# Build
# none, zero build by design

# Test
# none yet; runner arrives with /test
```

A husky `pre-commit` hook runs `lint-staged`, which applies `eslint --fix` and `prettier --write` to staged files before every commit. Both tools ignore `node_modules/` and `.agents/`.

## Specs

Stored in `docs/specs/`. Format: `docs/specs/NNNN-title.md`.

## Rules

- Functions are pure by default: same input, same output, no side effects. Push I/O, fetch, and DOM work to the edges and keep it explicit.
- Data is immutable. Use `const`, never mutate in place; prefer `map`, `filter`, `reduce` where readable.
- No shared mutable state. Module level variables are constants only. Composition over classes; a plain function beats a class here.
- Avoid `null`; use `undefined` or explicit checks.
- Expected failures return explicit state, not exceptions: `js/data/movies.js` exposes a `loadError` flag and accessors return empty results, pages render graceful empty or failed states.
- Documented public APIs: every exported function in shared modules (`js/data/`, `movie-card.js`, `navigation.js`) carries a JSDoc comment.
- Naming: kebab case file names, camelCase functions and variables, consistent across HTML, CSS, and JS.
- Older mobile browsers: avoid post ES2019 APIs (no `flatMap`); use the fallbacks in `js/dom.js` (`replaceChildren`, `onMediaChange`) for DOM APIs older Safari and Android WebViews lack.
- Accessibility baseline WCAG AA on all UI: semantic HTML, alt text, keyboard reachable controls, visible focus, sufficient contrast.
- Lint plus format runs before every commit via husky and lint-staged (`npm run lint`, `npm run format`, `npm run format:check`); unit tests plus `/check verify` is the testing gate; a basic CI check runs on push once the GitHub remote exists.

## Git

- integration: on
- branch prefix: feat/
- commit: per-milestone

## Agent skills

- [vanilla-web](.agents/skills/vanilla-web/): `baalimago/skills`, library free HTML/CSS/JS conventions for this stack
- [wcag-accessibility](.agents/skills/wcag-accessibility/): `mrKanoh/wcag-accessibility-skill`, WCAG 2.2 AA guidance for markup, ARIA, keyboard, contrast
- [accessibility-engineering](.agents/skills/accessibility-engineering/): `addyosmani/agent-skills`, accessibility audit, triage, and remediation workflow
- [vitest-skill](.agents/skills/vitest-skill/): `LambdaTest/agent-skills`, Vitest test patterns for when /test sets up the runner

Declined: serve, Vercel
MCP servers: Playwright MCP (recommended), Chrome DevTools MCP (recommended), AccessLumens MCP (recommended), A11yEco MCP (recommended)

## Context files

<!-- Nested AGENTS.md files are listed here as they are created -->

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._
