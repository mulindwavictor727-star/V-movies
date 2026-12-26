#!/usr/bin/env node
/* SEO generator (spec 0010): writes one static page per movie at
 * movie/<slug>/index.html and one per genre at genre/<name>/index.html,
 * injects a managed metadata block into the hand authored pages, and
 * writes sitemap.xml plus robots.txt. Reads data/movies.json and never
 * writes to it. Output is deterministic: the same catalogue produces
 * byte identical files.
 *
 * Usage: npm run seo [rootDir]
 *
 * rootDir defaults to the repository root and exists so tests can point the
 * generator at a temporary fixture tree instead of the committed pages.
 *
 * SITE_ORIGIN is a single constant below; update it when the production
 * domain lands (spec 0010 follow-up) and rerun this script. */

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_ORIGIN = 'https://v-movies-iota.vercel.app';

const SEO_START = '<!-- seo:start -->';
const SEO_END = '<!-- seo:end -->';
const META_DESCRIPTION_MAX = 160;
const RELATED_LIMIT = 6;
const GENRE_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MOVIE_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const STATIC_PAGES = [
  {
    file: 'index.html',
    path: '/',
    title: 'V Movies',
    description:
      'Browse a curated catalogue of films with accurate titles, posters, and details. Watch on the site.',
  },
  {
    file: 'about.html',
    path: '/about.html',
    title: 'About | V Movies',
    description:
      'What V Movies is, why it exists, and what to expect when you browse the catalogue.',
  },
  {
    file: 'categories.html',
    path: '/categories.html',
    title: 'Genres | V Movies',
    description:
      'Browse the V Movies catalogue by genre and find films to watch.',
  },
  {
    file: 'search.html',
    path: '/search.html',
    title: 'Search | V Movies',
    description: 'Search the V Movies catalogue by title, genre, and language.',
  },
  {
    file: '404.html',
    path: '/404.html',
    title: 'Page Not Found | V Movies',
    description:
      'This page does not exist. Head back to the V Movies catalogue.',
    noindex: true,
  },
  {
    file: 'preview.html',
    path: '/preview.html',
    title: 'Component Preview | V Movies',
    description: 'Internal component preview for the V Movies design system.',
    noindex: true,
  },
];

/* Vercel Web Analytics (plain HTML implementation): queues events on
   window.va, then the deferred script posts pageviews to /_vercel/insights.
   The script 404s harmlessly until Analytics is enabled on the Vercel
   project, so it is safe on every page including local previews. */
const ANALYTICS_SNIPPET = `    <script>
      window.va =
        window.va ||
        function () {
          (window.vaq = window.vaq || []).push(arguments);
        };
    </script>
    <script defer src="/_vercel/insights/script.js"></script>`;

function fatal(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* Same rule as js/genre-slug.js and the inline copy in categories.html. */
function slugifyGenre(name) {
  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function truncateDescription(description) {
  if (description.length <= META_DESCRIPTION_MAX) {
    return description;
  }
  const slice = description.slice(0, META_DESCRIPTION_MAX);
  const boundary = slice.lastIndexOf(' ');
  const cut = boundary > 0 ? slice.slice(0, boundary) : slice;
  return cut.trimEnd();
}

function metaDescription(movie) {
  const description =
    typeof movie.description === 'string' ? movie.description.trim() : '';
  if (description) {
    const truncated = truncateDescription(description);
    if (truncated) {
      return truncated;
    }
  }
  const year = movie.year ? ` (${movie.year})` : '';
  return `Watch ${movie.title}${year} on V Movies.`;
}

function movieCardHtml(movie) {
  const title = escapeHtml(movie.title);
  const meta = [
    Array.isArray(movie.genres) && movie.genres.length > 0
      ? movie.genres.join(', ')
      : '',
    movie.year ? String(movie.year) : '',
    typeof movie.language === 'string' ? movie.language : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const img = movie.poster
    ? `<img class="movie-card__poster-img" src="${escapeHtml(`/${movie.poster}`)}" alt="${title} poster" width="300" height="450" loading="lazy" decoding="async" onerror="this.classList.add('movie-card__poster-img--hidden')" />`
    : '';

  return [
    `<a class="movie-card" href="/movie/${encodeURIComponent(movie.slug)}/">`,
    '  <span class="movie-card__poster">',
    `    <span class="movie-card__poster-fallback type-body-md">${title}</span>`,
    img ? `    ${img}` : '',
    '  </span>',
    '  <span class="movie-card__body">',
    `    <span class="movie-card__title type-title-md">${title}</span>`,
    `    <span class="movie-card__meta type-body-sm">${escapeHtml(meta)}</span>`,
    '  </span>',
    '</a>',
  ]
    .filter(Boolean)
    .join('\n');
}

function movieCardsHtml(movies) {
  return movies.map(movieCardHtml).join('\n');
}

function relatedMovies(movie, movies) {
  const genres = Array.isArray(movie.genres) ? movie.genres : [];
  return movies
    .filter(
      (entry) =>
        entry &&
        entry.slug !== movie.slug &&
        Array.isArray(entry.genres) &&
        entry.genres.some((genre) => genres.includes(genre)),
    )
    .slice(0, RELATED_LIMIT);
}

function metaLineHtml(movie) {
  const items = [];
  if (movie.year) {
    items.push({ text: String(movie.year), year: true });
  }
  if (Array.isArray(movie.genres) && movie.genres.length > 0) {
    items.push({ text: movie.genres.join(', '), year: false });
  }
  if (movie.language) {
    items.push({ text: movie.language, year: false });
  }
  if (movie.translation) {
    items.push({ text: movie.translation, year: false });
  }
  return items
    .map(
      (item, index) =>
        `${index > 0 ? ' · ' : ''}<span class="movie-details__meta-item${item.year ? ' movie-details__meta-item--year' : ''}">${escapeHtml(item.text)}</span>`,
    )
    .join('');
}

function headBlock(lines) {
  return [SEO_START, ...lines, SEO_END].join('\n');
}

function staticMetaLines(page) {
  const canonical = `${SITE_ORIGIN}${page.path}`;
  const lines = [
    `    <title>${escapeHtml(page.title)}</title>`,
    `    <meta name="description" content="${escapeHtml(page.description)}" />`,
    `    <link rel="canonical" href="${canonical}" />`,
  ];
  if (page.noindex) {
    lines.push('    <meta name="robots" content="noindex" />');
  }
  lines.push(
    '    <meta property="og:type" content="website" />',
    '    <meta property="og:site_name" content="V Movies" />',
    `    <meta property="og:title" content="${escapeHtml(page.title)}" />`,
    `    <meta property="og:description" content="${escapeHtml(page.description)}" />`,
    `    <meta property="og:url" content="${canonical}" />`,
    '    <meta name="twitter:card" content="summary" />',
  );
  return lines;
}

function injectMetaBlock(html, block) {
  const managed = headBlock(block);
  if (html.includes(SEO_START) && html.includes(SEO_END)) {
    return html.replace(/<!-- seo:start -->[\s\S]*?<!-- seo:end -->/, managed);
  }
  const titleMatch = html.match(/<title>[\s\S]*?<\/title>/);
  if (!titleMatch) {
    fatal('static page has no <title> element to anchor the SEO block');
  }
  return html.replace(titleMatch[0], managed);
}

function siteNavHtml() {
  return `    <header class="site-header">
      <nav class="site-nav" aria-label="Primary">
        <a class="site-nav__wordmark type-headline-md" href="/index.html"
          ><span>V</span> MOVIES</a
        >
        <ul class="site-nav__list">
          <li>
            <a class="site-nav__link type-label-md" href="/index.html">Home</a>
          </li>
          <li>
            <a class="site-nav__link type-label-md" href="/search.html"
              >Search</a
            >
          </li>
          <li>
            <a class="site-nav__link type-label-md" href="/categories.html"
              >Genres</a
            >
          </li>
          <li>
            <a class="site-nav__link type-label-md" href="/about.html">About</a>
          </li>
        </ul>
      </nav>
    </header>`;
}

function siteFooterHtml() {
  return `    <footer class="site-footer">
      <div class="site-footer__inner">
        <span class="site-footer__wordmark type-title-lg"
          ><span>V</span> MOVIES</span
        >
        <p class="site-footer__tagline type-body-sm">One for all of us.</p>
      </div>
    </footer>`;
}

function movieJsonLd(movie, description) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Movie',
    name: movie.title,
    description,
    genre: Array.isArray(movie.genres) ? movie.genres : [],
  };
  if (movie.poster) {
    data.image = `${SITE_ORIGIN}/${movie.poster}`;
  }
  if (movie.year) {
    data.datePublished = String(movie.year);
  }
  data.sameAs = `https://www.youtube.com/watch?v=${movie.youtubeId}`;
  return JSON.stringify(data, null, 2).replace(/</g, '\\u003c');
}

function moviePageHtml(movie, related) {
  const title = escapeHtml(movie.title);
  const description = metaDescription(movie);
  const canonical = `${SITE_ORIGIN}/movie/${movie.slug}/`;
  const posterSrc = movie.poster ? `/${movie.poster}` : '';
  const posterImg = (className, hiddenClass, eager = false) =>
    movie.poster
      ? `<img class="${className}" src="${escapeHtml(posterSrc)}" alt="${title} poster" width="300" height="450" ${eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'} decoding="async" onerror="this.classList.add('${hiddenClass}')" />`
      : '';

  const metaLines = [
    `    <title>${title} | V Movies</title>`,
    `    <meta name="description" content="${escapeHtml(description)}" />`,
    `    <link rel="canonical" href="${canonical}" />`,
    '    <meta property="og:type" content="video.movie" />',
    '    <meta property="og:site_name" content="V Movies" />',
    `    <meta property="og:title" content="${title} | V Movies" />`,
    `    <meta property="og:description" content="${escapeHtml(description)}" />`,
    `    <meta property="og:url" content="${canonical}" />`,
  ];
  if (movie.poster) {
    metaLines.push(
      `    <meta property="og:image" content="${SITE_ORIGIN}/${escapeHtml(movie.poster)}" />`,
      `    <meta property="og:image:alt" content="${title} poster" />`,
    );
  }
  metaLines.push(
    '    <meta name="twitter:card" content="summary_large_image" />',
  );

  const playerPoster = posterImg(
    'movie-player__poster',
    'movie-player__poster--hidden',
    true,
  );
  const detailsPoster = posterImg(
    'movie-details__poster-img',
    'movie-details__poster-img--hidden',
  );

  const relatedSection =
    related.length > 0
      ? `      <section class="movie-related" aria-labelledby="related-heading">
        <h2 id="related-heading" class="type-headline-md movie-related__heading">
          Related movies
        </h2>
        <div class="movie-grid">
${indent(movieCardsHtml(related), '          ')}
        </div>
      </section>`
      : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
${headBlock(metaLines)}
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link
      rel="preload"
      href="/assets/fonts/playfair-display.woff2"
      as="font"
      type="font/woff2"
      crossorigin
    />
    <link
      rel="preload"
      href="/assets/fonts/raleway.woff2"
      as="font"
      type="font/woff2"
      crossorigin
    />
    <link rel="stylesheet" href="/css/style.css" />
    <link rel="stylesheet" href="/css/components.css" />
    <link rel="stylesheet" href="/css/movie.css" />
    <link rel="stylesheet" href="/css/responsive.css" />
    <script type="application/ld+json">
${movieJsonLd(movie, description)}
    </script>
${ANALYTICS_SNIPPET}
  </head>
  <body>
    <a class="skip-link" href="#main-content">Skip to main content</a>
${siteNavHtml()}
    <main class="page" id="main-content">
      <div class="movie-details">
        <section
          class="movie-player-section"
          aria-label="Video player for ${title}"
        >
          <div
            class="movie-player"
            data-youtube-id="${escapeHtml(movie.youtubeId)}"
            data-title="${title}"
          >
            <div class="movie-player__facade">
${playerPoster ? `              ${playerPoster}` : ''}
              <button
                class="movie-player__play"
                type="button"
                aria-label="Play ${title}"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                  class="movie-player__play-icon"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
              </button>
              <p class="movie-player__status type-label-sm" hidden>
                Loading player…
              </p>
            </div>
          </div>
          <noscript>
            <p class="type-body-sm">JavaScript is required to play videos.</p>
          </noscript>
        </section>
        <div class="movie-details__grid">
          <div class="movie-details__poster">
            <span class="movie-details__poster-fallback type-body-md"
              >${title}</span
            >
${detailsPoster ? `            ${detailsPoster}` : ''}
          </div>
          <div class="movie-details__info">
            <p class="movie-details__meta type-label-md">${metaLineHtml(movie)}</p>
            <h1 class="type-display-lg">${title}</h1>
            <p class="movie-details__description type-body-lg">
              ${escapeHtml(movie.description)}
            </p>
            <button
              class="btn btn--primary type-label-lg movie-details__play"
              type="button"
            >
              Play Movie
            </button>
          </div>
        </div>
${relatedSection}
      </div>
    </main>
${siteFooterHtml()}
    <script type="module" src="/js/navigation.js"></script>
    <script type="module" src="/js/movie-player.js"></script>
  </body>
</html>
`;
}

function genrePageHtml(entry) {
  const name = escapeHtml(entry.name);
  const slug = entry.slug;
  const title = `${name} Movies | V Movies`;
  const description = `Browse ${entry.name} movies on V Movies. ${entry.movies.length} titles in the catalogue.`;
  const canonical = `${SITE_ORIGIN}/genre/${slug}/`;

  const metaLines = [
    `    <title>${title}</title>`,
    `    <meta name="description" content="${escapeHtml(description)}" />`,
    `    <link rel="canonical" href="${canonical}" />`,
    '    <meta property="og:type" content="website" />',
    '    <meta property="og:site_name" content="V Movies" />',
    `    <meta property="og:title" content="${title}" />`,
    `    <meta property="og:description" content="${escapeHtml(description)}" />`,
    `    <meta property="og:url" content="${canonical}" />`,
    '    <meta name="twitter:card" content="summary" />',
  ];

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
${headBlock(metaLines)}
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link
      rel="preload"
      href="/assets/fonts/playfair-display.woff2"
      as="font"
      type="font/woff2"
      crossorigin
    />
    <link
      rel="preload"
      href="/assets/fonts/raleway.woff2"
      as="font"
      type="font/woff2"
      crossorigin
    />
    <link rel="stylesheet" href="/css/style.css" />
    <link rel="stylesheet" href="/css/components.css" />
    <link rel="stylesheet" href="/css/categories.css" />
    <link rel="stylesheet" href="/css/responsive.css" />
${ANALYTICS_SNIPPET}
  </head>
  <body>
    <a class="skip-link" href="#main-content">Skip to main content</a>
${siteNavHtml()}
    <main class="page" id="main-content">
      <h1 class="type-display-lg">${name} Movies</h1>
      <p class="type-body-md">
        ${entry.movies.length} title${entry.movies.length === 1 ? '' : 's'} in the catalogue.
      </p>
      <section class="catalogue-section" aria-label="${name} movies">
        <div class="movie-grid">
${indent(movieCardsHtml(entry.movies), '          ')}
        </div>
      </section>
      <p>
        <a class="btn btn--ghost type-label-md" href="/categories.html"
          >Browse all genres</a
        >
      </p>
    </main>
${siteFooterHtml()}
    <script type="module" src="/js/navigation.js"></script>
  </body>
</html>
`;
}

function indent(text, prefix) {
  return text
    .split('\n')
    .map((line) => (line ? `${prefix}${line}` : line))
    .join('\n');
}

function sitemapXml(urls) {
  const entries = urls
    .slice()
    .sort((a, b) => (a.loc < b.loc ? -1 : a.loc > b.loc ? 1 : 0))
    .map((entry) => {
      const lastmod = entry.lastmod
        ? `\n    <lastmod>${entry.lastmod}</lastmod>`
        : '';
      return `  <url>\n    <loc>${entry.loc}</loc>${lastmod}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

function robotsTxt() {
  return `User-agent: *\nAllow: /\nDisallow: /preview.html\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
}

async function formatHtml(filePath, html, config) {
  return prettier.format(html, {
    ...config,
    parser: 'html',
    filepath: filePath,
  });
}

async function writeFormatted(filePath, html, config) {
  writeFileSync(filePath, await formatHtml(filePath, html, config), 'utf8');
}

async function main(rootDir = REPO_ROOT) {
  if (!SITE_ORIGIN) {
    fatal('SITE_ORIGIN is empty; set the production origin in this script');
  }

  /* Prettier config is repo level; resolve it once per run instead of per
     file so generation stays fast on large catalogues. */
  const prettierConfig =
    (await prettier.resolveConfig(join(rootDir, 'index.html'))) ?? {};

  const cataloguePath = join(rootDir, 'data', 'movies.json');
  let catalogue;
  try {
    catalogue = JSON.parse(readFileSync(cataloguePath, 'utf8'));
  } catch (error) {
    fatal(`cannot read catalogue "${cataloguePath}": ${error.message}`);
  }
  if (!Array.isArray(catalogue)) {
    fatal(`"${cataloguePath}" must contain a top level array of movie entries`);
  }
  if (catalogue.length === 0) {
    fatal('catalogue is empty; nothing to generate');
  }

  catalogue.forEach((movie, index) => {
    const key = movie && movie.slug ? movie.slug : `#${index}`;
    for (const field of ['slug', 'title', 'youtubeId']) {
      if (!movie || typeof movie[field] !== 'string' || !movie[field]) {
        fatal(`entry ${key} is missing a usable "${field}"`);
      }
    }
    if (!MOVIE_SLUG_PATTERN.test(movie.slug)) {
      fatal(`entry ${key} has a slug outside the kebab case pattern`);
    }
  });

  /* Group movies by genre: case insensitive dedupe keeping first casing,
     catalogue array order inside each group (matches getGenreCounts). */
  const genres = new Map();
  for (const movie of catalogue) {
    const seenInMovie = new Set();
    for (const genre of Array.isArray(movie.genres) ? movie.genres : []) {
      if (typeof genre !== 'string' || !genre.trim()) {
        continue;
      }
      const name = genre.trim();
      const key = name.toLowerCase();
      if (seenInMovie.has(key)) {
        continue;
      }
      seenInMovie.add(key);
      if (!genres.has(key)) {
        genres.set(key, { name, slug: slugifyGenre(name), movies: [] });
      }
      genres.get(key).movies.push(movie);
    }
  }

  const slugOwners = new Map();
  for (const entry of genres.values()) {
    if (!GENRE_SLUG_PATTERN.test(entry.slug)) {
      fatal(`genre "${entry.name}" produces an invalid slug "${entry.slug}"`);
    }
    if (slugOwners.has(entry.slug)) {
      fatal(
        `genre slug collision: "${entry.name}" and "${slugOwners.get(entry.slug)}" both produce "${entry.slug}"`,
      );
    }
    slugOwners.set(entry.slug, entry.name);
  }

  /* Generated directories are fully owned by this script: wipe and rewrite
     so deleted catalogue entries or genres lose their pages. */
  for (const dir of ['movie', 'genre']) {
    rmSync(join(rootDir, dir), { recursive: true, force: true });
    mkdirSync(join(rootDir, dir), { recursive: true });
  }

  for (const movie of catalogue) {
    const dir = join(rootDir, 'movie', movie.slug);
    mkdirSync(dir, { recursive: true });
    await writeFormatted(
      join(dir, 'index.html'),
      moviePageHtml(movie, relatedMovies(movie, catalogue)),
      prettierConfig,
    );
  }

  for (const entry of genres.values()) {
    const dir = join(rootDir, 'genre', entry.slug);
    mkdirSync(dir, { recursive: true });
    await writeFormatted(
      join(dir, 'index.html'),
      genrePageHtml(entry),
      prettierConfig,
    );
  }

  for (const page of STATIC_PAGES) {
    const filePath = join(rootDir, page.file);
    let html;
    try {
      html = readFileSync(filePath, 'utf8');
    } catch (error) {
      fatal(`cannot read "${page.file}": ${error.message}`);
    }
    await writeFormatted(
      filePath,
      injectMetaBlock(html, staticMetaLines(page)),
      prettierConfig,
    );
  }

  const urls = [
    { loc: `${SITE_ORIGIN}/` },
    { loc: `${SITE_ORIGIN}/about.html` },
    { loc: `${SITE_ORIGIN}/categories.html` },
    { loc: `${SITE_ORIGIN}/search.html` },
    ...catalogue.map((movie) => ({
      loc: `${SITE_ORIGIN}/movie/${movie.slug}/`,
      lastmod: movie.dateAdded,
    })),
    ...[...genres.values()].map((entry) => ({
      loc: `${SITE_ORIGIN}/genre/${entry.slug}/`,
    })),
  ];

  writeFileSync(join(rootDir, 'sitemap.xml'), sitemapXml(urls), 'utf8');
  writeFileSync(join(rootDir, 'robots.txt'), robotsTxt(), 'utf8');

  console.log(
    `seo: generated ${catalogue.length} movie pages, ${genres.size} genre pages, 6 static page meta blocks, sitemap.xml, robots.txt`,
  );
}

const rootDir = process.argv[2] ? resolve(process.argv[2]) : REPO_ROOT;
main(rootDir).catch((error) => {
  console.error(`ERROR: ${error.message}`);
  process.exit(1);
});
