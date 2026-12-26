/* Integration tests for scripts/generate-seo.mjs (spec 0010).
 * Each test builds a temporary fixture tree (data/movies.json plus minimal
 * static pages) and spawns the generator against it, so committed pages are
 * never touched. Assertions run on squashed HTML because Prettier may wrap
 * attributes across lines. */

import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(REPO_ROOT, 'scripts', 'generate-seo.mjs');
const SITE_ORIGIN = 'https://v-movies-iota.vercel.app';

const STATIC_PAGE_FILES = [
  'index.html',
  'about.html',
  'categories.html',
  'search.html',
  '404.html',
  'preview.html',
];

const MINIMAL_PAGE =
  '<!doctype html>\n<html><head><title>Fixture</title></head><body></body></html>\n';

const createdRoots = [];

function validEntry(overrides = {}) {
  return {
    slug: 'fixture-movie',
    title: 'Fixture Movie',
    description: 'A fixture entry for the SEO generator tests.',
    genres: ['Drama'],
    language: 'English',
    translation: 'Original',
    year: 2024,
    youtubeId: 'dQw4w9WgXcQ',
    poster: 'assets/images/posters/fixture-movie.jpg',
    dateAdded: '2026-01-15',
    ...overrides,
  };
}

function makeRoot(entries) {
  const root = mkdtempSync(join(tmpdir(), 'vm-seo-'));
  createdRoots.push(root);
  mkdirSync(join(root, 'data'), { recursive: true });
  writeFileSync(join(root, 'data', 'movies.json'), JSON.stringify(entries));
  for (const file of STATIC_PAGE_FILES) {
    writeFileSync(join(root, file), MINIMAL_PAGE);
  }
  return root;
}

function runSeo(root) {
  return spawnSync(process.execPath, [SCRIPT, root], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
}

function squash(html) {
  return html.replace(/\s+/g, ' ');
}

function readGenerated(root, ...parts) {
  return readFileSync(join(root, ...parts), 'utf8');
}

function snapshotTree(root) {
  const files = {};
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) {
        walk(path);
      } else {
        files[path.slice(root.length)] = readFileSync(path);
      }
    }
  };
  walk(root);
  return files;
}

afterAll(() => {
  for (const root of createdRoots) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe('generate-seo', () => {
  // covers: spec 0010 AC-1, AC-2, AC-3, AC-4, AC-5
  it('generates a movie page with complete head metadata, JSON-LD, and static body', () => {
    const root = makeRoot([validEntry()]);
    const result = runSeo(root);
    expect(result.status).toBe(0);

    const html = squash(
      readGenerated(root, 'movie', 'fixture-movie', 'index.html'),
    );

    expect(html).toContain('<title>Fixture Movie | V Movies</title>');
    expect(html).toContain(
      'name="description" content="A fixture entry for the SEO generator tests."',
    );
    expect(html).toContain(
      `rel="canonical" href="${SITE_ORIGIN}/movie/fixture-movie/"`,
    );
    expect(html).toContain('property="og:type" content="video.movie"');
    expect(html).toContain(
      `property="og:image" content="${SITE_ORIGIN}/assets/images/posters/fixture-movie.jpg"`,
    );
    expect(html).toContain(
      'property="og:image:alt" content="Fixture Movie poster"',
    );
    expect(html).toContain('name="twitter:card" content="summary_large_image"');

    expect(html).toContain('"@type": "Movie"');
    expect(html).toContain('"name": "Fixture Movie"');
    expect(html).toContain('"genre": ["Drama"]');
    expect(html).toContain('"datePublished": "2024"');
    expect(html).toContain(
      '"sameAs": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"',
    );

    expect(html).toContain('<h1 class="type-display-lg">Fixture Movie</h1>');
    expect(html).toContain('alt="Fixture Movie poster"');
    expect(html).toContain('data-youtube-id="dQw4w9WgXcQ"');
    expect(html).toContain('>2024</span');
    expect(html).toContain('>Drama</span');
    expect(html).toContain('>English</span');
    expect(html).toContain('>Original</span');
  }, 60_000);

  // covers: spec 0010 AC-5 (related movies rule)
  it('renders related movies by genre overlap, excluding self, in catalogue order', () => {
    const root = makeRoot([
      validEntry(),
      validEntry({
        slug: 'related-one',
        title: 'Related One',
        genres: ['Drama', 'Comedy'],
        youtubeId: 'AAAAAAAAAAA',
      }),
      validEntry({
        slug: 'related-two',
        title: 'Related Two',
        genres: ['Drama', 'Thriller'],
        youtubeId: 'BBBBBBBBBBB',
      }),
      validEntry({
        slug: 'unrelated',
        title: 'Unrelated',
        genres: ['Action'],
        youtubeId: 'CCCCCCCCCCC',
      }),
    ]);
    expect(runSeo(root).status).toBe(0);

    const html = readGenerated(root, 'movie', 'fixture-movie', 'index.html');
    expect(html).toContain('href="/movie/related-one/"');
    expect(html).toContain('href="/movie/related-two/"');
    expect(html).not.toContain('href="/movie/unrelated/"');
    expect(html.indexOf('related-one')).toBeLessThan(
      html.indexOf('related-two'),
    );
  }, 60_000);

  // covers: spec 0010 AC-8
  it('generates one genre page per distinct genre with static cards', () => {
    const root = makeRoot([
      validEntry({ genres: ['Drama', 'Sci-Fi'] }),
      validEntry({
        slug: 'second-film',
        title: 'Second Film',
        genres: ['sci-fi'],
        youtubeId: 'EEEEEEEEEEE',
      }),
    ]);
    expect(runSeo(root).status).toBe(0);

    const drama = squash(readGenerated(root, 'genre', 'drama', 'index.html'));
    expect(drama).toContain('<title>Drama Movies | V Movies</title>');
    expect(drama).toContain(
      `rel="canonical" href="${SITE_ORIGIN}/genre/drama/"`,
    );
    expect(drama).toContain('href="/movie/fixture-movie/"');
    expect(drama).not.toContain('href="/movie/second-film/"');

    const scifi = readGenerated(root, 'genre', 'sci-fi', 'index.html');
    expect(scifi).toContain('href="/movie/fixture-movie/"');
    expect(scifi).toContain('href="/movie/second-film/"');
  }, 60_000);

  // covers: spec 0010 key invariant (genre slug uniqueness)
  it('exits 1 on a genre slug collision instead of silently merging', () => {
    const root = makeRoot([
      validEntry({ genres: ['Sci-Fi'] }),
      validEntry({
        slug: 'other-film',
        title: 'Other Film',
        genres: ['Sci Fi'],
        youtubeId: 'FFFFFFFFFFF',
      }),
    ]);
    const result = runSeo(root);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('genre slug collision');
    expect(result.stderr).toContain('sci-fi');
  }, 60_000);

  // covers: spec 0010 AC-1, AC-2, AC-9 (static page meta injection)
  it('injects managed meta blocks into static pages with noindex on 404 and preview', () => {
    const root = makeRoot([validEntry()]);
    expect(runSeo(root).status).toBe(0);

    const index = squash(readGenerated(root, 'index.html'));
    expect(index).toContain('<!-- seo:start -->');
    expect(index).toContain('<!-- seo:end -->');
    expect(index).toContain(`rel="canonical" href="${SITE_ORIGIN}/"`);
    expect(index.match(/seo:start/g)).toHaveLength(1);

    for (const file of ['404.html', 'preview.html']) {
      const html = readGenerated(root, file);
      expect(html).toContain('name="robots" content="noindex"');
    }
    expect(readGenerated(root, 'search.html')).toContain(
      `rel="canonical" href="${SITE_ORIGIN}/search.html"`,
    );
  }, 60_000);

  // covers: spec 0010 AC-9
  it('writes sitemap.xml with the canonical set and lastmod, and robots.txt', () => {
    const root = makeRoot([
      validEntry(),
      validEntry({
        slug: 'second-film',
        title: 'Second Film',
        genres: ['Action'],
        youtubeId: 'EEEEEEEEEEE',
        dateAdded: '2026-02-20',
      }),
    ]);
    expect(runSeo(root).status).toBe(0);

    const sitemap = readGenerated(root, 'sitemap.xml');
    for (const loc of [
      `${SITE_ORIGIN}/`,
      `${SITE_ORIGIN}/about.html`,
      `${SITE_ORIGIN}/categories.html`,
      `${SITE_ORIGIN}/search.html`,
      `${SITE_ORIGIN}/movie/fixture-movie/`,
      `${SITE_ORIGIN}/movie/second-film/`,
      `${SITE_ORIGIN}/genre/drama/`,
      `${SITE_ORIGIN}/genre/action/`,
    ]) {
      expect(sitemap).toContain(`<loc>${loc}</loc>`);
    }
    expect(sitemap).toContain('<lastmod>2026-01-15</lastmod>');
    expect(sitemap).toContain('<lastmod>2026-02-20</lastmod>');
    expect(sitemap).not.toContain('preview.html');
    expect(sitemap).not.toContain('404.html');
    expect(sitemap).not.toContain('movie.html');

    const robots = readGenerated(root, 'robots.txt');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain('Disallow: /preview.html');
    expect(robots).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);
  }, 60_000);

  // covers: spec 0010 AC-11 (determinism)
  it('produces byte identical output when run twice on the same catalogue', () => {
    const root = makeRoot([validEntry()]);
    expect(runSeo(root).status).toBe(0);
    const first = snapshotTree(root);
    expect(runSeo(root).status).toBe(0);
    const second = snapshotTree(root);
    expect(Object.keys(second).sort()).toEqual(Object.keys(first).sort());
    for (const path of Object.keys(first)) {
      expect(second[path].equals(first[path]), path).toBe(true);
    }
  }, 60_000);

  // covers: spec 0010 AC-11 (stale output removal)
  it('removes generated pages and sitemap entries for deleted catalogue entries', () => {
    const root = makeRoot([
      validEntry(),
      validEntry({
        slug: 'doomed-film',
        title: 'Doomed Film',
        genres: ['Horror'],
        youtubeId: 'GGGGGGGGGGG',
      }),
    ]);
    expect(runSeo(root).status).toBe(0);
    expect(existsSync(join(root, 'movie', 'doomed-film'))).toBe(true);
    expect(existsSync(join(root, 'genre', 'horror'))).toBe(true);

    writeFileSync(
      join(root, 'data', 'movies.json'),
      JSON.stringify([validEntry()]),
    );
    expect(runSeo(root).status).toBe(0);

    expect(existsSync(join(root, 'movie', 'doomed-film'))).toBe(false);
    expect(existsSync(join(root, 'genre', 'horror'))).toBe(false);
    expect(existsSync(join(root, 'movie', 'fixture-movie'))).toBe(true);

    const sitemap = readGenerated(root, 'sitemap.xml');
    expect(sitemap).not.toContain('doomed-film');
    expect(sitemap).not.toContain('horror');
  }, 60_000);

  // covers: spec 0010 security model (catalogue text cannot inject markup)
  it('escapes catalogue strings so they cannot inject markup into generated HTML', () => {
    const root = makeRoot([
      validEntry({
        title: '"><script>alert(1)</script>',
        description: 'Tom & "Jerry"\'s <b>adventure</b>',
        genres: ['Drama<script>'],
      }),
    ]);
    expect(runSeo(root).status).toBe(0);

    const html = readGenerated(root, 'movie', 'fixture-movie', 'index.html');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('<b>adventure</b>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('Tom &amp; &quot;Jerry&quot;&#39;s');
  }, 60_000);

  // covers: spec 0010 data validation fatal path
  it('exits 1 when an entry is missing a usable slug, title, or youtubeId', () => {
    const noYoutube = validEntry();
    delete noYoutube.youtubeId;
    const root = makeRoot([noYoutube]);
    const result = runSeo(root);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('missing a usable "youtubeId"');
  }, 60_000);
});
