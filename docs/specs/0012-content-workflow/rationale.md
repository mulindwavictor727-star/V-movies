# 0012 · Movie content workflow: rationale

Decision history for spec 0012. The build spec lives in `index.md`.

## Context

The catalogue in `data/movies.json` is the product. Every page on the site renders from it, and spec 0003 already fixes the entry shape and the validator that enforces it at commit time. Spec 0010 adds a second gate: generated movie, genre, and sitemap pages must be regenerated with `npm run seo` and committed, and CI fails the push if they drift. What does not exist yet is the human process that feeds those gates: where a candidate movie comes from, what counts as a verified YouTube upload, which source facts may be taken from, what poster art is acceptable under copyright, and how a finished entry travels from a JSON edit to a live deploy.

The forces shaping this decision are accuracy and rights. The scope's done condition is explicit: adding one real verified movie must follow the documented workflow with no invented information. Poster art is the sharpest edge, because the site hosts image files locally and republishing studio art without a license is a real exposure, while the YouTube powered catalogue makes the video's own thumbnail a tempting but legally murkier fallback. The maintainer is a solo operator, so the workflow must be cheap enough to actually repeat, which argues against tooling that costs more to build and maintain than it saves.

The consequence of not deciding is that the first few additions set the de facto standard by accident, provenance is never recorded, and a rights or accuracy mistake is discovered only after it is live and indexed.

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
