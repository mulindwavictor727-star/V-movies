# 0003 · Movie catalogue data model

**Date**: 2026-12-25
**Status**: In Progress

## Summary

This spec fixes the exact shape of every entry in `data/movies.json` and adds a validator that enforces it. Every movie gets a kebab case slug, a controlled genre list, explicit featured and trending flags, and a poster path tied to its slug. A small Node script checks the whole catalogue and runs automatically before every commit, so a bad or duplicate entry can never reach the site. Adding a movie becomes a matter of filling in the documented fields correctly.

## Requirements

**User stories**:

- As the content maintainer, I want a precise documented schema so I can add a verified movie entry without further decisions.
- As the site, I want guaranteed field shapes so pages render movie cards and details without defensive coding for malformed entries.
- As the engineer, I want duplicates, bad formats, and missing assets blocked at commit time so the catalogue stays clean.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):

- **AC-1**: The spec documents the complete movie entry shape: every field, its type, whether it is required, and its validation rule, sufficient to author a new entry without further decisions.
- **AC-2**: `npm run validate` exits 0 when `data/movies.json` is `[]` and when every entry satisfies the schema.
- **AC-3**: The validator accepts a fixture entry that satisfies every rule, verified without adding invented movies to `movies.json`.
- **AC-4**: Validation fails when an entry is missing a required field, has a wrong type, or contains a field not in the schema.
- **AC-5**: Validation fails on a slug that is not kebab case, on duplicate slugs, and on duplicate `youtubeId` values, and reports every violation found rather than stopping at the first.
- **AC-6**: Validation fails on a genre outside the controlled list, a `translation` value outside `Original`, `Translated`, `Dubbed`, a malformed or future `dateAdded`, a `year` outside the plausible range, or a `youtubeId` that does not match the 11 character pattern.
- **AC-7**: Validation fails when `poster` is not `assets/images/posters/<slug>.<ext>` with a supported extension, or when the referenced file does not exist; poster files that no entry references produce a warning without failing validation.
- **AC-8**: lint-staged runs the validator when `data/movies.json` or files under `assets/images/posters/` are staged, so a bad entry blocks the commit.
- **AC-9**: Validator output lists every error found, grouped by entry (slug when the entry has a usable slug string, otherwise its array index), distinguishes errors from warnings, and exits nonzero only when errors exist.

## Decision

**Chosen option**: Option 1: Hand rolled validator script enforced at pre commit

The catalogue contract is defined by this spec and enforced by `scripts/validate-movies.mjs`, a zero dependency Node script run through `npm run validate` and wired into lint-staged so violations block commits.

## Feature design

**Data model sketch**:

`data/movies.json` is a top level JSON array of movie objects. No `id` field; `slug` is the identity. No relationships exist between entries.

| Field           | Type     | Required | Rules                                                                                                                                                                                                        |
| --------------- | -------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `slug`          | string   | yes      | kebab case `^[a-z0-9]+(-[a-z0-9]+)*$`, unique across the catalogue, immutable once live because URLs depend on it; no explicit length limit beyond the pattern                                               |
| `title`         | string   | yes      | nonempty, no leading or trailing whitespace, no tabs or newlines                                                                                                                                             |
| `originalTitle` | string   | yes      | same string rules as `title`; repeats `title` when the movie has no distinct original title                                                                                                                  |
| `description`   | string   | yes      | nonempty, no leading or trailing whitespace, no tabs or newlines                                                                                                                                             |
| `genres`        | string[] | yes      | nonempty array, no duplicate values within an entry (exact, case sensitive match), every value from the controlled list: Action, Adventure, Comedy, Romance, Thriller, Horror, Sci-Fi, Drama, Animation, War |
| `language`      | string   | yes      | nonempty free text; the validator checks presence only, any capitalization is accepted                                                                                                                       |
| `translation`   | enum     | yes      | exactly one of `Original`, `Translated`, `Dubbed`                                                                                                                                                            |
| `year`          | integer  | no       | inclusive range 1888 through next calendar year, computed in UTC at validation time                                                                                                                          |
| `youtubeId`     | string   | yes      | 11 character YouTube ID pattern `[A-Za-z0-9_-]{11}`, unique across the catalogue (exact, case sensitive match)                                                                                               |
| `poster`        | string   | yes      | must equal `assets/images/posters/<slug>.<ext>` where ext is `jpg`, `jpeg`, `png`, or `webp`, and the file must exist on disk; the extension is the only type check, no content sniffing                     |
| `featured`      | boolean  | yes      | explicit `true` or `false`                                                                                                                                                                                   |
| `trending`      | boolean  | yes      | explicit `true` or `false`                                                                                                                                                                                   |
| `dateAdded`     | string   | yes      | ISO `YYYY-MM-DD` calendar date, not in the future; compared against the UTC date at validation time so the result does not depend on the machine's timezone                                                  |

Cross entry and file rules: unknown fields on an entry are errors; duplicate `slug` or `youtubeId` across entries are errors (exact, case sensitive match); every referenced poster file must exist; files in `assets/images/posters/` referenced by no entry produce warnings only. An empty array `[]` is valid. Encoding is UTF-8 with or without BOM. If `assets/images/posters/` does not exist it is treated as empty: referenced posters fail existence and no orphan warnings are produced.

**State transitions** (if applicable):
Omit: catalogue entries have no lifecycle; they are added, edited, or removed by commit.

**API surface**:

| Command                                   | Key inputs                                              | Key outputs                                         | Exit behaviour                                                                                                 |
| ----------------------------------------- | ------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `npm run validate`                        | none; validates `data/movies.json`                      | grouped report of every error and warning on stdout | 0 when no errors (warnings allowed), 1 on any error, including fatal errors                                    |
| `node scripts/validate-movies.mjs [path]` | optional catalogue path, defaults to `data/movies.json` | same grouped report                                 | same exit behaviour; the path argument exists so fixtures can be validated without touching the real catalogue |

Output format: each error prints as an `ERROR:` line and each warning as a `WARNING:` line, grouped under the entry's slug, or `#<index>` when the entry has no usable slug string. Fatal errors (unreadable file, unresolvable path, permission denied) print to stderr and exit 1. The repo root is resolved from the script's own location (`scripts/` parent), never from the working directory or the catalogue path argument, so poster paths and `assets/images/posters/` always resolve against the repo root even when a fixture file elsewhere is validated. When lint-staged triggers the validator by a staged poster file, the script still validates `data/movies.json` from its default location, because orphan detection needs the real catalogue.

Key errors the validator must report: malformed JSON, top level value that is not an array, non object entries, missing or mistyped required fields, unknown fields, invalid enum or format values, duplicate slugs or video IDs, poster path violations, missing poster files.

**Value sourcing** (every value each action produces, computes, or displays names where it comes from):

| Action                             | Value produced / displayed                         | Source                                                                                                                  |
| ---------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| validate an entry                  | pass or fail per rule                              | the field rules in this spec, enforced by `scripts/validate-movies.mjs`                                                 |
| check poster path                  | expected path `assets/images/posters/<slug>.<ext>` | derived from the entry's own `slug` field                                                                               |
| check poster existence             | file present on disk                               | filesystem lookup of `assets/images/posters/<slug>.<ext>` relative to the repo root (resolved from the script location) |
| warn on orphans                    | poster files no entry references                   | directory listing of `assets/images/posters/` minus the set of `poster` field values                                    |
| check `dateAdded`                  | valid past or today calendar date                  | the entry's `dateAdded` compared to the current date                                                                    |
| serve a movie page (later feature) | movie resolved by slug                             | `js/data/movies.js` `getBySlug`, spec 0001, reads this schema's `slug` field                                            |

**Key invariants**:

- `slug` is unique, kebab case, and never changes once a movie is live (a convention enforced by the content workflow; the validator cannot detect a renamed slug in a JSON file).
- `youtubeId` is unique; no two entries point at the same video.
- Every `genres` value belongs to the controlled list; every `translation` is one of the three enum values.
- Every `poster` path is derived from the entry's slug and the file exists.
- `dateAdded` is a real calendar date, not in the future (UTC at validation time).
- No entry carries fields outside the schema.
- `movies.json` is always a JSON array, possibly empty.

**Security model**:
No user data, no authentication, no compliance scope. The validator constrains `poster` to `assets/images/posters/` so authored data cannot reference files elsewhere in the repo, and the `youtubeId` pattern fixes a safe charset for embed IDs. Validation happens at commit time on the maintainer's machine; there is no runtime validation because the data is trusted once it passes the gate.

**Critical test scenarios** (each maps to an acceptance criterion in ## Requirements):

- Happy path: a fixture entry satisfying every rule validates clean, and `[]` validates clean, verifies **AC-2**, **AC-3**
- Failure case: entries with a duplicate slug, an out of list genre, a missing poster file, and an unknown field all appear in one grouped error report with exit 1, verifies **AC-4**, **AC-5**, **AC-6**, **AC-7**, **AC-9**
- Edge case: an unreferenced poster file prints a warning and the run still exits 0, verifies **AC-7**, **AC-9**

## Build plan

Ordered for the project's Tracer Bullet approach: the thinnest working thread is catalogue JSON in, validation verdict out, then the pre commit gate, then proof across pass and fail fixtures.

1. Create `scripts/validate-movies.mjs`: argument parsing with `data/movies.json` as default, repo root resolved from the script location, JSON loading with a clear error for malformed input, top level array enforcement, and every per field rule from the data model sketch (required fields, types, enums, formats, whitespace rules, unknown fields, UTC based `year` and `dateAdded` checks, per entry error collection), satisfies **AC-1**, **AC-4**, **AC-6**, **AC-9**
2. Add cross entry and asset rules to the same script: slug and `youtubeId` uniqueness, per entry genre dedupe, poster path convention and file existence, orphan poster warnings, grouped output and exit codes, satisfies **AC-5**, **AC-7**, **AC-9**
3. Wire the gate: add the `validate` npm script and a lint-staged entry covering `data/movies.json` and `assets/images/posters/**`, document the command in `README.md`, satisfies **AC-8**
4. Prove the thread end to end: run the validator against `data/movies.json` (`[]`) and against temporary fixture files covering a fully valid entry and each failure class, then remove the fixtures, satisfies **AC-2**, **AC-3**

## Consequences

**Positive**:

- One written contract means a movie entry can be added by the content workflow with zero further design decisions; spec 13 can reference this spec directly.
- Bad data is blocked at commit time, the only gate that exists before Vercel deploys.
- Zero new dependencies; the validator is one readable script anyone can audit.
- `js/data/movies.js` needs no changes; the loader already returns whatever the array holds.

**Negative / tradeoffs**:

- The rules live in a hand written script, so evolving the schema means updating both this spec and the script; there is no schema file a third party tool can consume.
- `originalTitle` repeats `title` on entries with no distinct original title, a deliberate redundancy chosen for a uniform shape.
- Extending the genre or translation vocabularies requires editing the validator's lists, a deliberate speed bump against vocabulary drift.
- Until a GitHub remote and CI exist, pre commit is the only enforcement; a commit made with `--no-verify` or from another machine bypasses it.
- Slug immutability is a process convention, not a technical guarantee: the validator enforces format and uniqueness but cannot tell that a slug was renamed, so the content workflow owns that discipline.

**Neutral**:

- Validation runs on the maintainer's machine only; Vercel performs no checks at deploy time.
- The fixture based verification leaves no test files behind; a real test runner arrives with the `/test` workflow.
- Pages keep rendering gracefully on catalogue failure per spec 0001; this spec does not change runtime behaviour at all.

## Follow-up

- [ ] The content workflow feature (scope feature 13) should cite this spec as the add a movie contract and reference `npm run validate` as its final gate.
- [ ] After the build lands, `/sync` should add `npm run validate` to the Commands block in `AGENTS.md`.
- [ ] When a GitHub remote and CI exist, run `npm run validate` in CI as a second gate alongside the pre commit hook.
- [ ] If the genre or translation vocabularies need to grow, update the lists in `scripts/validate-movies.mjs` and this spec together.
