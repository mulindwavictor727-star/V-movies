# 0002 · Coding standards and tooling

**Status**: Assumed
**Date**: 2026-12-25
**Authorized by**: Admin, during /develop tooling

## Owed decision

Which lint, format, and pre commit enforcement tools the project uses. Spec 0001 deferred this to feature 2 without naming tools.

## Assumption built on

ESLint (flat config, `eslint:recommended`, browser globals, ES modules) lints all project JavaScript; Prettier formats HTML, CSS, JavaScript, JSON, and Markdown; husky provides the `pre-commit` hook and lint-staged runs ESLint and Prettier on staged files only. Vendored skill files under `.agents/` and `node_modules/` are excluded from both tools. npm scripts: `lint`, `format`, `format:check`, plus `prepare` wiring husky.

## Code area

`package.json`, `package-lock.json`, `eslint.config.js`, `.prettierrc` (or `prettier.config.js`), `.prettierignore`, `.husky/`, `AGENTS.md`

## Requirements

- `AGENTS.md` reflects the real stack
- lint and format run clean on the scaffold
- lint plus format runs before every commit once this lands

## Ratify

This decision was recorded by /develop, not deliberated. Run `/architect coding standards & tooling`
to deliberate and ratify it. Until then it stays flagged as an owed decision; it does not block marking the feature `done`.
