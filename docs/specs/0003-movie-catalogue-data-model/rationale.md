# 0003 · Movie catalogue data model: rationale

Decision record for spec 0003. The build spec lives in `index.md`.

## Context

Spec 0001 fixed the stack: a static site with no build step, where `js/data/movies.js` fetches `data/movies.json` once and every page renders from it. It deliberately left the JSON schema undecided. The catalogue is currently an empty array, so this is the cheapest possible moment to pin the contract down: nothing depends on it yet, and every later feature (catalogue loop, homepage, categories, search, content workflow) builds on whatever shape we choose here.

The product spec asks for accurate titles, original titles, genres, language, year, descriptions, and YouTube video IDs, plus featured and trending selections on the homepage. It also requires that duplicates and bad entries be caught before deploy, and that a movie entry can be added through an AI assisted workflow without inventing information. Without a written schema and an enforced check, every one of those promises depends on whoever edits the JSON remembering the rules.

The forces at play are small but real: the catalogue is hand curated by an AI agent following the content workflow, the site has no backend to sanitize data at runtime, and Vercel deploys whatever is committed. The only gate between a typo and production is the pre commit hook, so validation has to live there.

## Options considered

### Option 1: Hand rolled validator script enforced at pre commit

A single `scripts/validate-movies.mjs` Node script implements every rule (field shapes, enums, formats, uniqueness, poster file existence) with zero new dependencies. An npm script `validate` exposes it, and lint-staged runs it whenever the catalogue or poster assets are staged.

**Pros**:

- Zero new dependencies, matching the project's dependency free philosophy.
- Rules like poster file existence need real code anyway, so one script covers everything.
- The script doubles as documentation: reading it answers every schema question.

**Cons**:

- The rules live in code, not a portable schema document; if another tool ever needs the schema, it must be rewritten.
- Hand written checks can drift from the spec if the spec changes without updating the script.

### Option 2: JSON Schema document plus ajv

A canonical `data/movies.schema.json` describes the model and the ajv validator library (dev dependency only) checks structure, with a small script on top for file existence and duplicates.

**Pros**:

- The schema file is a standard, self describing artifact other tools can consume.
- ajv is battle tested and maintained by someone else.

**Cons**:

- Adds a dev dependency and two artifacts (schema plus script) to keep in sync.
- File existence and duplicate checks still need custom code, so the script does not disappear.
- The schema cannot express several of our rules (poster path derived from slug, file existence, cross entry uniqueness) without custom extensions anyway.

### Option 3: Convention only, no automated validation

Document the rules in this spec and rely on the AI content workflow and human review to follow them.

**Pros**:

- Nothing to build or maintain.

**Cons**:

- The scope explicitly requires bad entries to be caught before deploy; honour system does not satisfy that.
- Every future feature inherits silently malformed data risk.

## Rationale

Option 1 wins on operational reality: the project deliberately carries zero runtime dependencies and only boring dev tooling, the rule set is small and stable, and the checks that matter most (does the poster file exist, are two entries sharing a video) cannot be expressed in a static schema regardless. Option 2 buys a portable schema document at the cost of a dependency and a second artifact, for a catalogue that one person and one AI agent edit. Option 3 fails the scope's explicit dedupe and bad entry requirement.

On the schema sub decisions: a controlled genre list and a three value translation enum were chosen over free text because categories, search, and filtering all depend on consistent values and the vocabulary is small enough to live in one place. Boolean `featured` and `trending` flags were chosen over derived rules because the homepage should curate explicitly; ordering inside each section derives from `dateAdded` descending, so no sort field is needed. `originalTitle` is required on every entry even though it repeats `title` when there is no distinct original title; the engineer chose the uniform shape over the optional field, and the cost is some redundant data. Dropping the `id` field avoids two identifiers for one thing; the slug is the identity.
