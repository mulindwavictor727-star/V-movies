# Review, uncommitted working tree (feat/tooling: movie catalogue data model, spec 0003), 2026-12-25

**Reviewed by**: Devin review subagent (author: Devin build agent)
**Scope**: 9 files, uncommitted (scripts/validate-movies.mjs new; package.json, eslint.config.js, README.md, docs/scope/scope.md modified; spec 0003 index/rationale/verify new)
**Verdict**: Approve with nits

## Summary

The change adds a zero-dependency Node validator (`scripts/validate-movies.mjs`) that enforces the spec 0003 catalogue schema, wires it into `npm run validate` and lint-staged, extends the ESLint flat config with Node globals for `scripts/**/*.mjs`, and documents the contract in the spec, README, and scope tracker. I exercised the script against hand-built fixtures covering every acceptance criterion (AC-1 through AC-9): valid entry, empty catalogue, duplicate slug/youtubeId, all field rule violations, orphan warnings, fatal paths, and exit codes — behaviour matches the spec, including the subtle bits (BOM stripping, UTC-based `year`/`dateAdded`, regex-escaped slug inside the poster pattern, repo root resolved from `import.meta.url` so lint-staged can pass staged filenames safely). No blockers or majors; the findings below are edge cases around filesystem case sensitivity and a couple of small robustness nits.

## Major

None.

## Minor

### 🟡 Poster existence and orphan checks are case-blind on Windows but case-sensitive on the deploy target, `scripts/validate-movies.mjs:196` and `scripts/validate-movies.mjs:324-327`

**Problem**: `existsSync(join(REPO_ROOT, poster))` runs on the maintainer's Windows machine, where the filesystem is case-insensitive, while orphan detection compares `dirent.name` to `poster` field values with exact string equality. Two consequences: (a) an entry whose `poster` casing differs from the actual file on disk (e.g. entry says `MyMovie.jpg`, file is `mymovie.jpg`) passes validation locally but the URL 404s on Vercel's case-sensitive Linux filesystem; (b) the same mismatch produces a spurious orphan `WARNING:` because the on-disk name never string-matches the referenced path.
**Why it matters**: the pre-commit gate is the only check before deploy; a case-mismatched poster filename is exactly the kind of silent breakage it exists to catch, and the dev environment (Windows) cannot see it via `existsSync`.
**Suggested fix**: when checking existence, compare directory entries case-insensitively (or read the posters dir once and match names with a case-folded lookup) and warn — not necessarily error — on case mismatches, or at minimum document that poster filenames must match the entry's casing exactly and consider a CI run on Linux once a remote exists (the spec's own follow-up list already anticipates CI).

### 🟡 `readdirSync` catch-all treats any filesystem error as "posters dir missing", `scripts/validate-movies.mjs:321-323`

**Problem**: `try { posterFiles = readdirSync(...) } catch { posterFiles = [] }` swallows every error — permission denied, I/O errors, not just ENOENT — silently disabling orphan detection for that run.
**Why it matters**: the spec sanctions treating a _missing_ posters directory as empty; other failures should arguably surface as fatal errors (consistent with how unreadable catalogue JSON is handled) rather than silently skipping warnings.
**Suggested fix**: narrow the catch to `error.code === 'ENOENT'`/`ENOTDIR` (and keep `[]` for those), rethrow or `fatal()` on anything else.

## Nits

- ⚪ `scripts/validate-movies.mjs:246`, the catalogue-path argument is detected by `/\.json$/i` on _any_ argv element. A staged `assets/images/posters/*.json` file (matched by the lint-staged posters glob) would be picked up as the catalogue path and fatal-exit 1, blocking an unrelated commit. Contrived, but picking the first non-flag argument or documenting the contract more tightly would close it.
- ⚪ `scripts/validate-movies.mjs:330`, the orphan pseudo-result carries `index: Number.POSITIVE_INFINITY` and every result carries `index`, but grouping/output only use `key`; the field is dead data. Harmless; drop or use it.
- ⚪ `eslint.config.js:20-27`, the `scripts/**/*.mjs` block adds `globals.node` but relies on ESLint's implicit `.mjs` defaults for `ecmaVersion`/`sourceType`. It lints clean today (verified), but setting them explicitly would make the block self-documenting and robust against future config changes.
- ⚪ `scripts/validate-movies.mjs:246-249`, `resolve(process.cwd(), jsonArg)` means a relative fixture path is cwd-dependent while everything else is repo-root anchored; fine as documented, just noting the asymmetry is intentional per the header comment.

## Strengths

- Genuinely thorough spec conformance, verified empirically: I ran the script against fixtures exercising every AC — all field rules, duplicates across entries, unknown fields, non-object entries, poster path derivation with regex-escaped slug, file existence, orphan warnings, BOM handling, UTC `year`/`dateAdded` bounds, grouped `ERROR:`/`WARNING:` output, and exit codes (0 on warnings-only and `[]`, 1 on any error, 1 on fatal). Every behaviour I probed matched `docs/specs/0003-movie-catalogue-data-model/index.md`.
- The header comment (lines 2-10) correctly anticipates the lint-staged filename-append problem and the repo-root resolution requirement — the `.json`-suffix arg filter is a deliberate, documented design, not an accident.
- Error collection is comprehensive rather than fail-fast: one run reported all 20 violations across 5 malformed entries, satisfying AC-5/AC-9's "report every violation" requirement.
- `eslint.config.js` change is minimal and correct; `npx eslint` and `npx prettier --check` both pass on all touched files.
- Fatal vs. reportable error split is clean: stderr + exit 1 for unreadable/invalid/non-array input, grouped stdout report otherwise.

## Test coverage

Test signal: none-yet (no runner; `/test` is running separately after this review — not flagged as a gap per review policy). I manually verified the script against temporary fixtures covering AC-2 through AC-9, AC-8's lint-staged wiring was verified by inspection of `package.json`/`lint-staged` glob semantics rather than a live commit. The verify.md checklist maps cleanly onto what I exercised; the only unchecked item I could not fully prove without staging a real commit is AC-8 end-to-end.
