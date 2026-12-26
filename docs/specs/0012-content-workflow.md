# 0012. Movie content workflow

**Date**: 2026-12-26
**Status**: In Progress

## Summary

This spec defines the repeatable process for growing the catalogue: how to pick a movie, verify its YouTube source, source facts and poster art with a clear rights rule, write the JSON entry, and land it through the existing validate, SEO, and pull request gates. The deliverable is a runbook at `docs/content-workflow.md` plus one real movie added end to end as proof. It turns "add a movie" from a memory exercise into a checklist anyone can follow without inventing information.

## Context

The catalogue in `data/movies.json` is the product. Every page on the site renders from it, and spec 0003 already fixes the entry shape and the validator that enforces it at commit time. Spec 0010 adds a second gate: generated movie, genre, and sitemap pages must be regenerated with `npm run seo` and committed, and CI fails the push if they drift. What does not exist yet is the human process that feeds those gates: where a candidate movie comes from, what counts as a verified YouTube upload, which source facts may be taken from, what poster art is acceptable under copyright, and how a finished entry travels from a JSON edit to a live deploy.

The forces shaping this decision are accuracy and rights. The scope's done condition is explicit: adding one real verified movie must follow the documented workflow with no invented information. Poster art is the sharpest edge, because the site hosts image files locally and republishing studio art without a license is a real exposure, while the YouTube powered catalogue makes the video's own thumbnail a tempting but legally murkier fallback. The maintainer is a solo operator, so the workflow must be cheap enough to actually repeat, which argues against tooling that costs more to build and maintain than it saves.

The consequence of not deciding is that the first few additions set the de facto standard by accident, provenance is never recorded, and a rights or accuracy mistake is discovered only after it is live and indexed.

## Requirements

**User stories**:

- As the content maintainer, I want a step by step runbook so I can add a verified movie without working the rules out again each time.
- As the site, I want every entry backed by a real YouTube upload and real facts so pages never show invented metadata.
- As a future maintainer or reviewer, I want poster and video provenance recorded in the pull request so rights questions can be answered later.
- As the engineer, I want the workflow proven once on a real movie so the runbook is known to work, not just plausible.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):

- **AC-1**: `docs/content-workflow.md` exists and documents the complete add path in order: candidate selection and dedupe check (normalized title plus year, per the rules below), YouTube source verification, metadata gathering, description writing, poster sourcing and preparation, JSON entry authoring, `npm run validate`, `npm run seo`, and landing the change on a `feat/` branch through a pull request.
- **AC-2**: The runbook documents the edit path (changing fields, replacing `youtubeId` only after verifying the new upload, replacing poster art, slug immutability) and the remove path (deleting the entry and its poster, regenerating SEO output, retiring the slug permanently).
- **AC-3**: The runbook defines YouTube acceptance rules: the upload must be the complete film, not a trailer, clip, recap, or alternate cut, and must be embeddable; channel choice and upload metadata quality are explicitly not gates.
- **AC-4**: The runbook names Wikipedia as the reference for factual fields (title, originalTitle, year, genres mapped to the spec 0003 controlled list, language) and Gemini or YouTube search only to surface candidate uploads, each confirmed on youtube.com before use; the description is written fresh in the site's voice and never copied verbatim.
- **AC-5**: The runbook defines poster rules: official press or marketing art is preferred; the thumbnail of the exact embedded video is the documented fallback, fetched from YouTube's public thumbnail URL for that video ID; the file lands at `assets/images/posters/<slug>.<ext>` as jpg or webp in 2:3 portrait at roughly 600px wide and under roughly 200KB; and the source of every poster is recorded in the pull request description.
- **AC-6**: The runbook defines the `translation` field by the upload's audio (Original for original language audio, Dubbed for a dubbed track, Translated for subtitled or otherwise language shifted versions) and gives rules of thumb for `featured` (editorial showcase picks, kept to a handful at a time) and `trending` (films with current buzz) without hard caps.
- **AC-7**: The runbook requires `npm run validate` then `npm run seo` before commit, in that order, requires generated `movie/`, `genre/`, `sitemap.xml`, and `robots.txt` changes to be committed in the same pull request, and routes all catalogue changes through a `feat/movie-<slug>` branch and a pull request into `dev`, with `dev` merged to `main` for the production deploy.
- **AC-8**: The runbook includes a reusable checklist covering one full addition, documents the reactive response to a video that later becomes unavailable (replace `youtubeId` with a freshly verified comparable upload when one exists and embeds, otherwise remove the entry), and states that `dateAdded` is the UTC date the entry is authored.
- **AC-9**: One real verified movie is added by following the runbook end to end and is left in the catalogue on a merged or open pull request, proving the workflow on real data.

## Options considered

### Option 1: Documented runbook only

A markdown runbook at `docs/content-workflow.md` that a human follows step by step, with the existing validator, SEO generator, lint-staged hook, and CI as the enforcement. No new code.

**Pros**:

- Zero new maintenance surface; the process is the artifact and it cannot drift from itself.
- Matches the Prototype workflow tier and the solo maintainer reality; every step is already a real command or a real judgment call.
- Fastest path to the scope's done condition, which is a documented process proven once.

**Cons**:

- Nothing mechanically prevents skipping a step; discipline lives in the checklist and review.
- Repetitive mechanical work (slug derivation, ID extraction, entry scaffolding) stays manual.

### Option 2: Runbook plus helper script

The runbook plus a small Node script that scaffolds a JSON entry from a YouTube URL and title, extracts the video ID, and runs the gates.

**Pros**:

- Removes the most error prone manual steps (ID extraction, JSON shape, kebab case slug).
- The script can encode the schema rules as it writes, catching mistakes before the validator runs.

**Cons**:

- New code to build, test, and keep in sync with spec 0003 whenever the schema evolves.
- Solves the cheap part of the workflow; verification, poster rights, and description quality stay manual anyway.

### Option 3: Script first automation

A script that takes a movie name, finds the video, downloads and normalizes the poster, writes the entry, and runs all gates, with the human only approving the result.

**Pros**:

- Maximum repeatability and minimum per movie effort at scale.

**Cons**:

- Video discovery and poster rights are exactly the steps that need human judgment; automating them invites silent wrong answers (hallucinated matches, rights violations).
- Largest build and maintenance cost for a catalogue that grows a few titles at a time; premature for the actual volume.

## Decision

**Chosen option**: Option 1: Documented runbook only

The workflow ships as `docs/content-workflow.md`, a human followed runbook linked from the README, enforced by the gates that already exist (`npm run validate`, lint-staged, `npm run seo` plus the CI sync check, and the `feat/` branch plus pull request flow). One real movie is added through it as the end to end proof.

## Feature design

**Data model sketch**:

No new persisted data. The workflow operates on the spec 0003 entry shape in `data/movies.json` and produces two artifacts per movie: the catalogue entry itself and a pull request whose description carries the provenance record (verified YouTube URL, Wikipedia article used, poster source). The runbook file `docs/content-workflow.md` is the only new repository artifact besides catalogue content.

Entry lifecycle for the workflow's purposes: `candidate` (a film under consideration) → `verified` (source and facts confirmed) → `live` (merged and deployed) → `edited` or `removed`. A removed slug is retired permanently and never reused, because indexed URLs would silently change meaning.

**State transitions** (if applicable):

- Add: candidate → verified → live. A candidate that fails verification is rejected and leaves no trace in the repo.
- Edit: live → live. `youtubeId` may change only through the same verification rules as an add; `slug` never changes.
- Remove: live → removed. The entry and its poster file are deleted, SEO output is regenerated, and the slug is retired.
- Dead video: live → edited (new verified `youtubeId`) or live → removed, chosen per movie when the failure is noticed.

**API surface**:

The "interface" is the runbook's ordered steps plus the existing commands. Each step names its gate.

| Step                  | Key inputs                                                                                            | Key outputs                                                                                                                                        | Gate                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Select candidate      | film idea from any source the maintainer chooses (personal picks, viewer requests); no gate on origin | dedupe check: normalized title (lowercase, punctuation stripped) plus year against existing entries, plus slug and `youtubeId` uniqueness          | none, manual                                         |
| Verify YouTube source | candidate film                                                                                        | accepted upload URL or rejection; thumbnail URL `https://i.ytimg.com/vi/<id>/maxresdefault.jpg` (fall back to `hqdefault.jpg`) for poster fallback | complete film and embeddable rules (AC-3)            |
| Gather facts          | film title                                                                                            | Wikipedia sourced fields; the English article is preferred, redirects are followed, and a candidate with no usable article is rejected             | reference rules (AC-4)                               |
| Author entry          | verified facts, poster file                                                                           | new object in `data/movies.json`, poster in `assets/images/posters/`                                                                               | `npm run validate`                                   |
| Regenerate SEO        | updated catalogue                                                                                     | `movie/`, `genre/`, `sitemap.xml`, `robots.txt` changes                                                                                            | `npm run seo` run after validate, plus CI sync check |
| Land change           | `feat/movie-<slug>` branch with entry, poster, generated pages                                        | pull request into `dev` with provenance in description; merge to `main` triggers the Vercel production deploy                                      | PR review, merge                                     |

**Value sourcing** (every value each action produces, computes, or displays names where it comes from):

| Action                                           | Value produced / displayed              | Source                                                                                                                                                                                                                                            |
| ------------------------------------------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| derive slug                                      | kebab case identifier                   | film title, transformed per spec 0003 slug rules; on collision append `-2`, `-3`, and so on; a retired slug is never reused                                                                                                                       |
| set title, originalTitle, year, genres, language | factual metadata                        | the film's Wikipedia article (English preferred, redirects followed); genres mapped into the spec 0003 controlled vocabulary by closest match, listing two genres when the film clearly spans both and the single most representative when unsure |
| set translation                                  | Original, Dubbed, or Translated         | the audio of the verified YouTube upload, per the runbook's audio rule                                                                                                                                                                            |
| set youtubeId                                    | 11 character video ID                   | parsed from the verified upload URL on youtube.com                                                                                                                                                                                                |
| write description                                | catalogue description text              | 1 to 3 sentences of original prose written from the Wikipedia facts, matching the tone of existing entries; never copied verbatim                                                                                                                 |
| choose poster file                               | `assets/images/posters/<slug>.<ext>`    | official press or marketing art preferred; otherwise the video's thumbnail fetched from `https://i.ytimg.com/vi/<id>/maxresdefault.jpg` (or `hqdefault.jpg`); normalized to jpg or webp, 2:3 portrait, roughly 600px wide, under roughly 200KB    |
| set featured, trending                           | boolean flags                           | maintainer judgment under the runbook's rules of thumb; homepage fallback behavior is spec 0006                                                                                                                                                   |
| set dateAdded                                    | ISO calendar date                       | the UTC date the entry is authored                                                                                                                                                                                                                |
| record provenance                                | video URL, reference URL, poster source | written in the pull request description; the schema has no field for it (spec 0003)                                                                                                                                                               |

**Key invariants**:

- A movie enters the catalogue only with a verified complete film upload, real sourced facts, and a rights cleared poster; a candidate with no usable Wikipedia article is rejected rather than sourced from a second reference, keeping one source of truth.
- `slug` is derived once and never changes; removal retires it permanently, and removal is a hard delete of the entry and poster file because git history is the archive.
- `youtubeId` uniqueness and every other field rule remain enforced by `scripts/validate-movies.mjs`; the runbook adds process, not new schema, so provenance stays in the pull request description and no schema field is added.
- Generated SEO pages are committed in the same pull request as the catalogue change; CI already fails on drift.
- Every catalogue change travels on a `feat/movie-<slug>` branch through a pull request into `dev`; `dev` merges to `main` for production; gates run in the order `npm run validate`, then `npm run seo`, then commit.
- The runbook itself is verified by executing it once on a real movie (AC-9); steps that prove wrong are corrected in the doc.

**Security model**:

Single maintainer, no user data, no authentication, no regulated compliance scope. The one real exposure is copyright on poster art, handled as a policy invariant (press or marketing art preferred, embedded video thumbnail as the documented fallback, provenance recorded per movie) rather than a technical control. YouTube embeds remain subject to YouTube's own terms; the workflow's embeddable check is the only technical gate available.

**Critical test scenarios** (each maps to an acceptance criterion in ## Requirements):

- Happy path: one real film goes candidate to merged pull request following every runbook step, verifies **AC-1** through **AC-9**
- Failure case: a candidate whose best upload is a trailer or clip is rejected at verification and produces no entry, verifying **AC-3**
- Failure case: an entry that violates a schema rule is blocked by `npm run validate` and lint-staged before commit, and generated page drift is blocked by CI, verifying **AC-7**
- Edge case: a live video dies; the runbook's reactive path replaces `youtubeId` through a fresh verification or removes the entry, verifying **AC-2**, **AC-8**

## Build plan

Ordered for the project's Tracer Bullet approach: the thinnest working thread is a minimal runbook proven by one real addition, then the runbook thickens to cover edit, remove, and failure paths it did not need for the first movie.

1. Draft `docs/content-workflow.md` covering the add path end to end: candidate selection, YouTube verification rules, Wikipedia fact sourcing, fresh description writing, poster sourcing and normalization, entry authoring, `dateAdded`, gates, branch and PR flow with the provenance template, satisfies **AC-1**, **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-7**, **AC-8**
2. Execute the runbook once for real: pick a verified film, produce the entry and poster, run `npm run validate` and `npm run seo`, open the `feat/` pull request with provenance, satisfies **AC-9**
3. Extend the runbook with the edit path, remove path, dead video response, and the reusable checklist, reconciled against what step 2 actually taught, satisfies **AC-2**, **AC-8**
4. Link the runbook from `README.md` and run lint, format, and `npm run validate` over the changed files, satisfies **AC-1**

## Consequences

**Positive**:

- Adding a movie becomes a checklist, not a judgment call made again each time; spec 0003's follow-up asking the content workflow to cite the schema is satisfied directly.
- Provenance in every pull request means rights and accuracy questions have an answer in git history forever.
- The poster rights policy is explicit: press art preferred, video thumbnail fallback documented, so the exposure is a known, bounded choice rather than an accident.
- The end to end proof means the runbook is validated by reality before it is trusted.

**Negative / tradeoffs**:

- The process is enforced by discipline and review, not tooling; a skipped step is caught only if a reviewer or the gates notice.
- The YouTube thumbnail fallback is legally weaker than press art; the spec accepts it as a documented exception, not an endorsement.
- Wikipedia coverage is thin for obscure or very new films, so some candidates will fail the reference rule and be skipped.
- Relying on Gemini for candidate discovery inherits its hallucination risk; the runbook mitigates by requiring confirmation on youtube.com but cannot eliminate it.
- The workflow assumes the maintainer supplies judgment (description voice, flag choices); it cannot be delegated to a script without losing the accuracy guarantee.

**Neutral**:

- No new dependencies, scripts, or schema fields; `scripts/validate-movies.mjs` and `scripts/generate-seo.mjs` are unchanged.
- Generated `movie/`, `genre/`, `sitemap.xml`, and `robots.txt` output grows by one movie's worth of files per addition, already the committed convention from spec 0010.
- The deployment pipeline (scope feature 12) is already live: the runbook's final step names the real flow, feature branch to `dev` pull request, then `dev` to `main` for the Vercel production deploy, with preview deploys on the feature branch.

## Follow-up

- [ ] If the thumbnail fallback proves common, consider a documented press art source list or a periodic rights review; not needed while press art remains preferred.
- [ ] If additions become frequent enough that manual scaffolding hurts, revisit Option 2 (a helper script) as a new spec; the runbook is written so a script could later automate its mechanical steps.
- [ ] Dead video handling is reactive by decision; if the catalogue grows large, a periodic manual audit cadence can be added to the runbook without a new spec.
