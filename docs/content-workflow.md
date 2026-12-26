# Content workflow: adding, editing, and removing movies

This runbook is the repeatable process for growing the catalogue in `data/movies.json`. Follow it top to bottom for every catalogue change. The goal is simple: every movie on the site is a real film, backed by a real YouTube upload, real facts, and a poster whose source you can explain later.

The contract for the entry itself lives in [spec 0003](specs/0003-movie-catalogue-data-model/index.md). This runbook adds the process around it. The gates that enforce both are already built: `npm run validate`, lint-staged on commit, `npm run seo`, and the CI drift check.

## The gates, in order

Every catalogue change travels the same path:

1. `npm run validate` must pass on `data/movies.json`.
2. `npm run seo` regenerates `movie/`, `genre/`, `sitemap.xml`, and `robots.txt`. Commit those generated changes in the same pull request.
3. Everything lands on a `feat/movie-<slug>` branch through a pull request into `dev`.
4. `dev` merges into `main`, and the merge triggers the Vercel production deploy.

Never commit a catalogue change without running both commands, in that order. CI fails the push if the generated pages drift from the catalogue.

## Add a movie

### 1. Pick a candidate and dedupe

Pick any film you want on the site. Before anything else, check it is not already there:

- Normalize the title (lowercase, strip punctuation) and compare it plus the release year against every existing entry in `data/movies.json`.
- Derive the slug (see step 6) and confirm it is unused. On a collision, append `-2`, `-3`, and so on.
- Confirm the `youtubeId` you plan to use is not already in the catalogue. The validator also enforces this, but catching it here saves a round trip.

A candidate that fails dedupe is rejected and leaves no trace in the repo.

### 2. Verify the YouTube source

Find the upload you intend to embed, then confirm it on youtube.com. Gemini or YouTube search are fine for surfacing candidates, but the upload is only real once you have opened it on youtube.com yourself.

The upload must satisfy all of these:

- It is the complete film: not a trailer, clip, recap, review, or alternate cut.
- It plays inside an embed on the site (open `https://www.youtube.com/embed/<id>` and confirm the player loads and plays).
- The runtime roughly matches the feature length. A 90 minute film uploaded as 12 minutes is a clip, not the film.

Channel choice and upload metadata quality are explicitly not gates. A small channel with a sloppy title still counts if the video is the complete, embeddable film. Note the exact upload URL and the channel name; you will record them in the pull request.

If no upload passes, reject the candidate. Do not substitute a different cut or a trailer.

### 3. Gather facts from Wikipedia

Open the film's article on Wikipedia. The English article is preferred; follow redirects. A candidate with no usable Wikipedia article is rejected rather than sourced from a second reference, so the catalogue keeps one source of truth.

Take these fields from the article:

- `title`: the article's film title.
- `originalTitle`: the original language title; repeat `title` when there is no distinct one.
- `year`: release year.
- `genres`: map the article's genres onto the controlled list in spec 0003 (Action, Adventure, Comedy, Romance, Thriller, Horror, Sci-Fi, Drama, Animation, War). List two genres when the film clearly spans both, and the single most representative one when unsure.
- `language`: the film's language as the article states it.

### 4. Write the description

Write 1 to 3 sentences of original prose from the facts you gathered, in the voice of the existing entries in `data/movies.json`. Read two or three current descriptions first and match their rhythm: one or two plain sentences, no marketing language, no plot spoilers beyond what a poster blur would give away. Never copy Wikipedia or any other source verbatim.

### 5. Source and prepare the poster

Poster art is the sharpest rights edge in this workflow, so the order matters:

1. **Preferred: official press or marketing art.** Look for the theatrical poster on TMDB (`themoviedb.org`, the film's posters page) or the studio's own materials. Wikipedia's file for the film often is the theatrical poster and is a reasonable source when nothing better exists.
2. **Fallback: the embedded video's thumbnail.** Fetch `https://i.ytimg.com/vi/<youtubeId>/maxresdefault.jpg`; if that 404s, use `hqdefault.jpg`. This is a documented exception, legally weaker than press art, so prefer step 1 whenever a real poster exists.

Whatever the source, the file lands at `assets/images/posters/<slug>.<ext>` and must be:

- `jpg` or `webp`
- 2:3 portrait aspect ratio
- roughly 600px wide
- under roughly 200KB

Normalize with whatever image tool you have so the result is exactly 600x900 pixels in 2:3 portrait, whatever shape the source was. A plain `scale=600:-2` is not enough on its own: it preserves the source proportions, so a 16:9 YouTube thumbnail would come out wide instead of portrait, and `npm run validate` checks the path and file existence, not the pixels. If the source is already 2:3, `ffmpeg -i in.jpg -vf "scale=600:-2" -q:v 4 out.jpg` is fine. For any other shape, pad the image onto a blurred fill so nothing is cropped away:

```sh
ffmpeg -i in.jpg -vf "split[bg][fg];[bg]scale=600:900:force_original_aspect_ratio=increase,crop=600:900,boxblur=20[bg2];[fg]scale=600:900:force_original_aspect_ratio=decrease[fg2];[bg2][fg2]overlay=(W-w)/2:(H-h)/2,format=yuv420p" -q:v 4 out.jpg
```

After normalizing, open the file and confirm it is exactly 600x900 and looks right (no awkward crop, no tiny image floating in blur). Only then write down exactly where the art came from; the pull request records it.

### 6. Author the entry

Add one object to the `data/movies.json` array following the spec 0003 field table exactly. Field by field:

- `slug`: kebab case from the film title. On collision append `-2`, `-3`, and so on. A retired slug (see Remove) is never reused.
- `title`, `originalTitle`, `year`, `genres`, `language`: from step 3.
- `description`: from step 4.
- `translation`: set by the audio of the verified upload:
  - `Original` when the viewer hears the film's original language audio with no translation layer.
  - `Dubbed` when the upload plays a dubbed audio track instead of the original language.
  - `Translated` when the upload shifts the language for the viewer in any other way, including subtitles or an added narration track in another language.
- `youtubeId`: the 11 character ID parsed from the verified upload URL.
- `poster`: `assets/images/posters/<slug>.<ext>` matching the file you saved.
- `featured`: `true` only for editorial showcase picks. Keep it to a handful of films at a time; the homepage falls back gracefully when nothing is featured, but featured should mean "we are proud to show this one", not a default.
- `trending`: `true` for films with current buzz worth surfacing. No hard cap, but if everything is trending, nothing is.
- `dateAdded`: the UTC date you authored the entry, `YYYY-MM-DD`.

### 7. Run the gates

In this order, before committing:

```sh
npm run validate
npm run seo
```

`validate` must exit clean. `seo` regenerates the static movie and genre pages plus `sitemap.xml` and `robots.txt`; those generated changes belong in the same commit as the entry and poster.

### 8. Land the change

- Branch: `feat/movie-<slug>` (for example `feat/movie-matilda-1996`).
- Commit the entry, the poster file, and the regenerated SEO output together.
- Open a pull request into `dev`. The description must carry the provenance record:

```markdown
## Provenance

- Film: <title> (<year>)
- Wikipedia: <article URL used for facts>
- YouTube: <full upload URL> (channel: <name>)
- Poster source: <where the art came from, e.g. TMDB posters page / YouTube thumbnail fallback>
```

- Review, merge into `dev`, then merge `dev` into `main` for the production deploy. Preview deploys run on the feature branch automatically.

## Edit a movie

Editing is the same path with a smaller diff:

- Changing descriptive fields (`description`, `featured`, `trending`, `genres`, `language`, `translation`, `year`) is a normal edit: change the JSON, run `npm run validate` then `npm run seo`, commit on a `feat/` branch, pull request into `dev`.
- `slug` never changes once the movie is live. Indexed URLs depend on it.
- `youtubeId` changes only after the new upload passes the same verification rules as an add (step 2). Record the new URL in the pull request provenance.
- Replacing poster art follows step 5's source rules and lands at the same `assets/images/posters/<slug>.<ext>` path.

## Remove a movie

Removal is a hard delete, because git history is the archive:

1. Delete the entry from `data/movies.json`.
2. Delete `assets/images/posters/<slug>.<ext>`.
3. Run `npm run validate` then `npm run seo` and commit the regenerated output (the movie page, genre pages, sitemap, and robots entries disappear).
4. Pull request into `dev` as usual.
5. Retire the slug permanently. Never reuse it for a different film; indexed URLs would silently change meaning.

## When a video dies

YouTube uploads disappear. When a movie's video stops playing:

1. Search for a comparable upload of the same film (same cut, same language treatment if possible).
2. If a replacement passes step 2's verification (complete film, embeddable), update `youtubeId`, record the new URL in the pull request provenance, and rerun the gates.
3. If no verified replacement exists, remove the entry per the Remove path. A dead embed is worse than no entry.

## Checklist: one full addition

Copy this into the pull request or a scratch note and tick it off:

- [ ] Dedupe check: normalized title + year, slug, and `youtubeId` all clear
- [ ] YouTube upload verified on youtube.com: complete film, embeddable, runtime matches
- [ ] Facts gathered from the English Wikipedia article (or candidate rejected)
- [ ] Description written fresh in the site's voice, not copied
- [ ] Poster sourced (press art preferred, video thumbnail fallback documented) and normalized to jpg/webp, 2:3, ~600px wide, under ~200KB
- [ ] Entry authored with every spec 0003 field, `translation` set by the upload's audio, `dateAdded` is today's UTC date
- [ ] `npm run validate` exits clean
- [ ] `npm run seo` run and generated `movie/`, `genre/`, `sitemap.xml`, `robots.txt` changes committed
- [ ] On a `feat/movie-<slug>` branch, pull request into `dev` with the provenance block filled in
