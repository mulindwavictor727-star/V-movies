# Verify: content workflow · spec 0012 · updated 2026-12-26

_Steps derived from spec 0012 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] Open `docs/content-workflow.md` and confirm the add path lists, in order: candidate selection and dedupe, YouTube verification, metadata gathering, description writing, poster sourcing and preparation, JSON entry authoring, `npm run validate`, `npm run seo`, and landing on a `feat/` branch through a pull request → AC-1
- [ ] Confirm the runbook documents the edit path (field edits, `youtubeId` only after re-verifying the new upload, poster replacement, slug immutability) and the remove path (delete entry and poster, regenerate SEO, retire slug permanently) → AC-2
- [ ] Confirm the YouTube rules require the complete film (not trailer, clip, recap, or alternate cut) and an embeddable upload, and state that channel choice and upload metadata quality are not gates → AC-3
- [ ] Confirm the runbook names Wikipedia as the reference for factual fields, Gemini or YouTube search only to surface candidates confirmed on youtube.com, and fresh non-copied descriptions → AC-4
- [ ] Confirm the poster rules prefer official press or marketing art, document the `https://i.ytimg.com/vi/<id>/maxresdefault.jpg` (then `hqdefault.jpg`) fallback, require `assets/images/posters/<slug>.<ext>` as jpg or webp in 2:3 portrait at roughly 600px wide and under roughly 200KB, and require the poster source in the pull request → AC-5
- [ ] Confirm `translation` is defined by the upload's audio (Original, Dubbed, Translated) and `featured`/`trending` have rules of thumb without hard caps → AC-6
- [ ] Confirm the runbook requires `npm run validate` then `npm run seo` in that order, generated `movie/`, `genre/`, `sitemap.xml`, and `robots.txt` changes in the same pull request, and routes catalogue changes through `feat/movie-<slug>` into `dev` with `dev` to `main` for deploy → AC-7
- [ ] Confirm the reusable checklist covers one full addition, the dead video response (replace `youtubeId` with a freshly verified comparable upload or remove the entry), and `dateAdded` as the UTC authored date → AC-8
- [ ] Confirm the Matilda (1996) entry is on open PR #19 with validate clean, SEO regenerated, and provenance in the PR body → AC-9
- [ ] Open `movie/matilda-1996/` on the preview deploy or locally and confirm the page renders the entry (title, poster, description, genres, language, year) → AC-9

## Commands

- [ ] `npm run validate` → exits 0 with 3 entries, 0 errors, 0 warnings → AC-7
- [ ] `npm run seo` → regenerates movie/, genre/, sitemap.xml, robots.txt with no drift on a second run → AC-7
- [ ] `git log origin/dev..feat/movie-matilda-1996 --name-only` → shows `data/movies.json`, `assets/images/posters/matilda-1996.jpg`, `movie/matilda-1996/`, and changed `genre/`/`sitemap.xml` in the same commits → AC-7, AC-9

## Acceptance-criteria coverage

- AC-1 … runbook add path order → UI step 1 · AC-2 … edit and remove paths → UI step 2 · AC-3 … YouTube rules → UI step 3 · AC-4 … sourcing rules → UI step 4 · AC-5 … poster rules → UI step 5 · AC-6 … translation and flags → UI step 6 · AC-7 … gates and branch flow → UI step 7 plus Commands · AC-8 … checklist, dead video, dateAdded → UI step 8 · AC-9 … real movie proof → UI steps 9 to 10 plus Commands
