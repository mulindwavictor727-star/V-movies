/* Integration tests for scripts/validate-movies.mjs.
 * Each test spawns the validator against a temporary fixture catalogue and
 * asserts on exit code and grouped output. Poster existence is checked
 * against the real assets/images/posters directory, so tests that need a
 * referenced file create it there and remove it afterwards. */

import { spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(REPO_ROOT, 'scripts', 'validate-movies.mjs');
const POSTERS_DIR = join(REPO_ROOT, 'assets', 'images', 'posters');

let fixtureDir;

const RUN_ID = `${process.pid.toString(36)}-${Date.now().toString(36)}`;
const SLUG = `vitest-valid-${RUN_ID}`;
const VALID_POSTER = `assets/images/posters/${SLUG}.jpg`;
const ORPHAN_POSTER = `assets/images/posters/vitest-orphan-${RUN_ID}.png`;
const DIR_SLUG = `vitest-dir-${RUN_ID}`;
const DIR_POSTER = `assets/images/posters/${DIR_SLUG}.jpg`;

const createdPaths = [];

function trackCreated(path) {
  createdPaths.push(path);
  return path;
}

function validEntry(overrides = {}) {
  return {
    slug: SLUG,
    title: 'Vitest Valid',
    originalTitle: 'Vitest Valid',
    description: 'A fixture entry that satisfies every schema rule.',
    genres: ['Drama', 'Sci-Fi'],
    language: 'English',
    translation: 'Original',
    year: 2024,
    youtubeId: 'dQw4w9WgXcQ',
    poster: VALID_POSTER,
    featured: true,
    trending: false,
    dateAdded: '2026-01-01',
    ...overrides,
  };
}

function runValidator(args = []) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
}

function writeFixture(name, value) {
  const path = join(fixtureDir, name);
  writeFileSync(
    path,
    typeof value === 'string' ? value : JSON.stringify(value),
  );
  return path;
}

function validate(entries) {
  return runValidator([writeFixture('catalogue.json', entries)]);
}

beforeAll(() => {
  fixtureDir = mkdtempSync(join(tmpdir(), 'vm-validate-'));
  mkdirSync(POSTERS_DIR, { recursive: true });
  writeFileSync(trackCreated(join(POSTERS_DIR, `${SLUG}.jpg`)), '', {
    flag: 'wx',
  });
  mkdirSync(trackCreated(join(POSTERS_DIR, `${DIR_SLUG}.jpg`)), {
    recursive: true,
  });
  const orphanName = ORPHAN_POSTER.split('/').pop();
  writeFileSync(trackCreated(join(POSTERS_DIR, orphanName)), '', {
    flag: 'wx',
  });
});

afterAll(() => {
  for (const path of createdPaths) {
    rmSync(path, { recursive: true, force: true });
  }
  rmSync(fixtureDir, { recursive: true, force: true });
});

describe('validate-movies', () => {
  // covers: AC-2
  it('exits 0 when the catalogue is an empty array', () => {
    const result = validate([]);
    expect(result.status).toBe(0);
    expect(result.stdout).not.toContain('ERROR:');
  });

  // covers: AC-2
  it('exits 0 on the shipped data/movies.json with no arguments', () => {
    const result = runValidator();
    expect(result.status).toBe(0);
  });

  // covers: AC-3
  it('accepts a fixture entry that satisfies every rule', () => {
    const result = validate([validEntry()]);
    expect(result.status).toBe(0);
    expect(result.stdout).not.toContain('ERROR:');
  });

  // covers: AC-4
  it('fails on a missing required field, a wrong type, and an unknown field', () => {
    const entry = validEntry();
    delete entry.description;
    entry.year = 'nineteen';
    entry.extraField = true;
    const result = validate([entry]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('missing required field "description"');
    expect(result.stdout).toContain('year must be an integer');
    expect(result.stdout).toContain('unknown field "extraField"');
  });

  // covers: AC-5
  it('fails on a non kebab slug and reports every violation, not just the first', () => {
    const result = validate([
      validEntry({ slug: 'Not_Kebab!', title: '  padded  ' }),
      validEntry({ slug: 'also-bad_slug' }),
    ]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('slug must be kebab case');
    expect(result.stdout).toContain('title must be nonempty');
    expect(result.stdout.match(/slug must be kebab case/g)).toHaveLength(2);
  });

  // covers: AC-5
  it('fails on duplicate slugs and duplicate youtubeId values across entries', () => {
    const result = validate([
      validEntry({ slug: 'shared-slug', youtubeId: 'AAAAAAAAAAA' }),
      validEntry({
        slug: 'shared-slug',
        youtubeId: 'AAAAAAAAAAA',
        title: 'Second',
      }),
    ]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('duplicate slug "shared-slug"');
    expect(result.stdout).toContain('duplicate youtubeId "AAAAAAAAAAA"');
  });

  // covers: AC-6
  it('fails on an out of list genre, a duplicate genre, and a bad translation', () => {
    const result = validate([
      validEntry({
        genres: ['Drama', 'Drama', 'Western'],
        translation: 'Subtitled',
      }),
    ]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('genres contains duplicate "Drama"');
    expect(result.stdout).toContain(
      '"Western" is not in the controlled genre list',
    );
    expect(result.stdout).toContain('translation must be one of');
  });

  // covers: AC-6
  it('fails on an out of range year and a malformed or future dateAdded', () => {
    const tomorrow = new Date(Date.now() + 86_400_000)
      .toISOString()
      .slice(0, 10);
    const result = validate([
      validEntry({ year: 1800, dateAdded: tomorrow }),
      validEntry({
        slug: 'bad-date',
        youtubeId: 'BBBBBBBBBBB',
        dateAdded: '2026-02-30',
      }),
    ]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('year must be between');
    expect(result.stdout).toContain('dateAdded must not be in the future');
    expect(result.stdout).toContain('dateAdded is not a real calendar date');
  });

  // covers: AC-6
  it('fails on a youtubeId that does not match the 11 character pattern', () => {
    const result = validate([validEntry({ youtubeId: 'too-short' })]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(
      'youtubeId must match the 11 character pattern',
    );
  });

  it('rejects youtubeId and dateAdded values with trailing line breaks', () => {
    const result = validate([
      validEntry({ youtubeId: 'dQw4w9WgXcQ\n', dateAdded: '2026-01-01\n' }),
    ]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(
      'youtubeId must match the 11 character pattern',
    );
    expect(result.stdout).toContain(
      'dateAdded must be an ISO calendar date YYYY-MM-DD',
    );
  });

  // covers: AC-7
  it('fails when poster is not derived from the slug or the file is missing', () => {
    const result = validate([
      validEntry({ poster: 'assets/images/posters/other-name.jpg' }),
      validEntry({
        slug: 'missing-poster',
        youtubeId: 'CCCCCCCCCCC',
        poster: 'assets/images/posters/missing-poster.jpg',
      }),
    ]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(
      `poster must be "assets/images/posters/${SLUG}.<ext>"`,
    );
    expect(result.stdout).toContain(
      'poster file "assets/images/posters/missing-poster.jpg" does not exist',
    );
  });

  it('fails when the poster path exists but is a directory', () => {
    const result = validate([
      validEntry({ slug: DIR_SLUG, poster: DIR_POSTER }),
    ]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(
      `poster path "${DIR_POSTER}" is not a file`,
    );
  });

  // covers: AC-7, AC-9
  it('warns on an unreferenced poster file without failing validation', () => {
    const result = validate([validEntry()]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('WARNING:');
    expect(result.stdout).toContain(ORPHAN_POSTER);
  });

  // covers: AC-9
  it('groups output under the entry slug, or #index when no usable slug exists', () => {
    const noSlug = validEntry();
    delete noSlug.slug;
    const result = validate([validEntry({ title: '  bad  ' }), noSlug]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('vitest-valid');
    expect(result.stdout).toContain('#1');
    expect(result.stdout).toContain('  ERROR:');
  });

  // covers: AC-4, AC-9 (fatal path)
  it('exits 1 with an error on malformed JSON and on a non array top level', () => {
    const badJson = runValidator([writeFixture('bad.json', '{oops')]);
    expect(badJson.status).toBe(1);
    expect(badJson.stderr).toContain('ERROR:');

    const notArray = validate({ nope: true });
    expect(notArray.status).toBe(1);
    expect(notArray.stderr).toContain('top level array');
  });

  // covers: AC-8 (wiring contract; the commit blocking itself is a manual verify step)
  it('is wired into package.json validate script, lint-staged globs, and the pre-commit hook', () => {
    const pkg = JSON.parse(
      spawnSync('node', ['-p', 'JSON.stringify(require("./package.json"))'], {
        cwd: REPO_ROOT,
        encoding: 'utf8',
      }).stdout,
    );
    expect(pkg.scripts.validate).toContain('validate-movies.mjs');
    expect(pkg['lint-staged']['data/movies.json']).toBeDefined();
    expect(pkg['lint-staged']['assets/images/posters/**']).toBeDefined();

    const hook = readFileSync(join(REPO_ROOT, '.husky', 'pre-commit'), 'utf8');
    expect(hook).toContain('validate-movies.mjs');
  });
});
