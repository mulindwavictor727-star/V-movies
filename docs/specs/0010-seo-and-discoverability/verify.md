# Verify: SEO & discoverability · spec 0010 · updated 2026-12-26

_Steps derived from spec 0010 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] View source of `/movie/8-heads-in-a-duffel-bag/` → unique `<title>`, meta description, `<link rel="canonical">` under `SITE_ORIGIN` at `/movie/<slug>/`, full OG set (`og:type=video.movie`, `og:title`, `og:description`, `og:url`, absolute `og:image`, `og:image:alt`), `twitter:card=summary_large_image`, all in raw HTML → AC-1, AC-2, AC-3
- [ ] Same source → JSON-LD `Movie` object with `name`, `description`, `image`, `genre`, `datePublished`, and `sameAs` pointing at the YouTube watch URL for the entry's `youtubeId` → AC-4
- [ ] Render the movie page with JavaScript disabled → `h1` title, meta line (year · genres · language · translation), description, poster `alt="<title> poster"` all present as static markup; related movies row follows the spec 0005 rule (genre overlap, self excluded, array order, cap 6, absent when empty) → AC-5
- [ ] Click the play control → `youtube-nocookie.com` iframe loads only after click with `rel=0`; simulate embed failure or wait past the 10s timeout → fallback panel appears; no YouTube request before activation → AC-6
- [ ] Open `movie.html?slug=8-heads-in-a-duffel-bag` → lands on `/movie/8-heads-in-a-duffel-bag/`; `movie.html?slug=bogus` and `movie.html` with no slug → 404 page → AC-7
- [ ] Open `/genre/comedy/` → own title, meta description, canonical, OG tags, and that genre's movies as static cards; `/genre/not-a-genre/` → 404 page → AC-8
- [ ] Movie cards, hero Watch Now / More Details, related movies, genre tiles on `categories.html`, homepage genre chips, and search result chips → all resolve to clean `/movie/<slug>/` and `/genre/<name>/` URLs; `movie.html?slug=` and `categories.html?genre=` appear only inside the redirect pages → AC-10
- [ ] Value sourcing: temporarily remove an entry from `data/movies.json` → `npm run seo` → that movie's page, any orphaned genre page, and its sitemap entry are gone; restore the entry → `npm run seo` → everything regenerates → AC-11
- [ ] Value sourcing: change a genre's casing or add a new genre to one entry → `npm run seo` → genre page title/description/cards reflect the catalogue's distinct genre set in array order → AC-8
- [ ] View `sitemap.xml` → exactly the canonical indexable set (home, about, categories, search, every movie, every genre), movie `lastmod` equals each entry's `dateAdded`; view `robots.txt` → allow all, `Disallow: /preview.html`, `Sitemap:` line; `preview.html` and `404.html` carry `<meta name="robots" content="noindex">` → AC-9

## Commands

- [ ] `npm run seo` twice in a row → `git status` clean / byte-identical output (deterministic regeneration) → AC-11
- [ ] `npm run lint && npm run format:check && npm run validate && npm test` → all pass with generated files committed → AC-11
- [ ] `npm run dev` → `/movie/<slug>` (no slash) 301s to `/movie/<slug>/` which serves 200; unknown movie or genre URL returns the styled 404 page → AC-7, AC-8

## Acceptance-criteria coverage

- AC-1 … covered by steps 1, 7 · AC-2 … step 1 · AC-3 … step 1 · AC-4 … step 2 · AC-5 … step 3 · AC-6 … step 4 · AC-7 … steps 5, 10 · AC-8 … steps 6, 9 · AC-9 … step 8 · AC-10 … step 7 · AC-11 … steps 7, 8, 9, commands 1–2
