# Verify: Coding standards & tooling · spec 0002 · updated 2026-12-25

_This assumed spec has no numbered acceptance criteria; steps derive from its "Done when": `AGENTS.md` reflects the real stack and lint/format run clean on the scaffold._

## Commands

- [x] `npm run lint` → exits 0 with no errors → ESLint flat config lints all project JS
- [x] `npm run format:check` → "All matched files use Prettier code style!" → scaffold is formatted
- [x] Stage a file and commit → husky `pre-commit` runs `lint-staged` (eslint --fix + prettier --write) → pre commit enforcement works
- [x] `git log` → shows the tooling commit on `feat/tooling` → change is committed per milestone

## Acceptance-criteria coverage

- `AGENTS.md` reflects the real stack → covered by reading `AGENTS.md` (commands, dependencies, and rules sections name eslint, prettier, husky, lint-staged)
- Lint runs clean on the scaffold → covered by the `npm run lint` step
- Format runs clean on the scaffold → covered by the `npm run format:check` step
- Lint plus format runs before every commit → covered by the husky pre commit step
