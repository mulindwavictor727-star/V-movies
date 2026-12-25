#!/usr/bin/env node
/* Catalogue validator for data/movies.json.
 * Enforces the schema in docs/specs/0003-movie-catalogue-data-model/index.md.
 *
 * Usage: node scripts/validate-movies.mjs [catalogue.json]
 * The optional path must end in .json; other arguments are ignored so
 * lint-staged can invoke this script with staged poster file names and
 * the real catalogue is still validated from its default location.
 * The repo root is resolved from this script's location, never the
 * working directory, so poster paths always resolve against the repo. */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_CATALOGUE = join(REPO_ROOT, 'data', 'movies.json');
const POSTERS_DIR = join(REPO_ROOT, 'assets', 'images', 'posters');

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*(?![\s\S])/;
const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}(?![\s\S])/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?![\s\S])/;
const MIN_YEAR = 1888;

const GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Romance',
  'Thriller',
  'Horror',
  'Sci-Fi',
  'Drama',
  'Animation',
  'War',
];
const TRANSLATIONS = ['Original', 'Translated', 'Dubbed'];

const STRING_FIELDS = ['slug', 'title', 'originalTitle', 'description'];
const REQUIRED_FIELDS = [
  ...STRING_FIELDS,
  'genres',
  'language',
  'translation',
  'youtubeId',
  'poster',
  'featured',
  'trending',
  'dateAdded',
];
const KNOWN_FIELDS = new Set([...REQUIRED_FIELDS, 'year']);

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isCleanString(value) {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.trim() === value &&
    !/[\t\n\r]/.test(value)
  );
}

function isRealDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function validateEntry(entry) {
  const errors = [];
  const warnings = [];

  if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
    return { slug: undefined, errors: ['entry must be an object'], warnings };
  }

  for (const field of Object.keys(entry)) {
    if (!KNOWN_FIELDS.has(field)) {
      errors.push(`unknown field "${field}"`);
    }
  }
  for (const field of REQUIRED_FIELDS) {
    if (!(field in entry)) {
      errors.push(`missing required field "${field}"`);
    }
  }

  const slug = entry.slug;
  const slugIsString = typeof slug === 'string';

  if ('slug' in entry) {
    if (!slugIsString) {
      errors.push('slug must be a string');
    } else if (!SLUG_PATTERN.test(slug)) {
      errors.push(
        'slug must be kebab case: lowercase letters, digits, and single hyphens',
      );
    }
  }

  for (const field of STRING_FIELDS) {
    if (field === 'slug' || !(field in entry)) {
      continue;
    }
    if (typeof entry[field] !== 'string') {
      errors.push(`${field} must be a string`);
    } else if (!isCleanString(entry[field])) {
      errors.push(
        `${field} must be nonempty with no leading or trailing whitespace and no tabs or newlines`,
      );
    }
  }

  if ('genres' in entry) {
    const genres = entry.genres;
    if (!Array.isArray(genres)) {
      errors.push('genres must be an array');
    } else {
      if (genres.length === 0) {
        errors.push('genres must contain at least one genre');
      }
      const seen = new Set();
      genres.forEach((genre, index) => {
        if (typeof genre !== 'string' || !GENRES.includes(genre)) {
          errors.push(
            `genres[${index}] ${JSON.stringify(genre)} is not in the controlled genre list`,
          );
        }
        if (typeof genre === 'string') {
          if (seen.has(genre)) {
            errors.push(`genres contains duplicate "${genre}"`);
          }
          seen.add(genre);
        }
      });
    }
  }

  if ('language' in entry) {
    if (
      typeof entry.language !== 'string' ||
      entry.language.trim().length === 0
    ) {
      errors.push('language must be a nonempty string');
    }
  }

  if ('translation' in entry) {
    if (!TRANSLATIONS.includes(entry.translation)) {
      errors.push(`translation must be one of: ${TRANSLATIONS.join(', ')}`);
    }
  }

  if ('year' in entry) {
    const year = entry.year;
    const nextYear = new Date().getUTCFullYear() + 1;
    if (typeof year !== 'number' || !Number.isInteger(year)) {
      errors.push('year must be an integer');
    } else if (year < MIN_YEAR || year > nextYear) {
      errors.push(`year must be between ${MIN_YEAR} and ${nextYear}`);
    }
  }

  if ('youtubeId' in entry) {
    if (typeof entry.youtubeId !== 'string') {
      errors.push('youtubeId must be a string');
    } else if (!YOUTUBE_ID_PATTERN.test(entry.youtubeId)) {
      errors.push(
        'youtubeId must match the 11 character pattern [A-Za-z0-9_-]{11}',
      );
    }
  }

  if ('poster' in entry) {
    const poster = entry.poster;
    if (typeof poster !== 'string') {
      errors.push('poster must be a string');
    } else if (!slugIsString) {
      errors.push(
        'poster must be "assets/images/posters/<slug>.<ext>" but the entry has no usable slug',
      );
    } else {
      const expected = new RegExp(
        `^assets/images/posters/${escapeRegExp(slug)}\\.(jpg|jpeg|png|webp)$`,
      );
      if (!expected.test(poster)) {
        errors.push(
          `poster must be "assets/images/posters/${slug}.<ext>" with extension jpg, jpeg, png, or webp`,
        );
      } else {
        let posterStat;
        try {
          posterStat = statSync(join(REPO_ROOT, poster));
        } catch {
          posterStat = undefined;
        }
        if (!posterStat) {
          errors.push(`poster file "${poster}" does not exist`);
        } else if (!posterStat.isFile()) {
          errors.push(`poster path "${poster}" is not a file`);
        }
      }
    }
  }

  for (const field of ['featured', 'trending']) {
    if (field in entry && typeof entry[field] !== 'boolean') {
      errors.push(`${field} must be a boolean`);
    }
  }

  if ('dateAdded' in entry) {
    const dateAdded = entry.dateAdded;
    if (typeof dateAdded !== 'string') {
      errors.push('dateAdded must be a string');
    } else {
      const match = DATE_PATTERN.exec(dateAdded);
      if (!match) {
        errors.push('dateAdded must be an ISO calendar date YYYY-MM-DD');
      } else {
        const [year, month, day] = match.slice(1).map(Number);
        if (!isRealDate(year, month, day)) {
          errors.push('dateAdded is not a real calendar date');
        } else {
          const today = new Date().toISOString().slice(0, 10);
          if (dateAdded > today) {
            errors.push('dateAdded must not be in the future');
          }
        }
      }
    }
  }

  return {
    slug:
      slugIsString && SLUG_PATTERN.test(slug) && slug.length > 0
        ? slug
        : undefined,
    errors,
    warnings,
  };
}

function fatal(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

function main() {
  const jsonArg = process.argv.slice(2).find((arg) => /\.json$/i.test(arg));
  const cataloguePath = jsonArg
    ? resolve(process.cwd(), jsonArg)
    : DEFAULT_CATALOGUE;

  let text;
  try {
    text = readFileSync(cataloguePath, 'utf8');
  } catch (error) {
    fatal(`cannot read catalogue "${cataloguePath}": ${error.message}`);
  }
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }

  let catalogue;
  try {
    catalogue = JSON.parse(text);
  } catch (error) {
    fatal(`"${cataloguePath}" is not valid JSON: ${error.message}`);
  }
  if (!Array.isArray(catalogue)) {
    fatal(`"${cataloguePath}" must contain a top level array of movie entries`);
  }

  const results = catalogue.map((entry, index) => {
    const result = validateEntry(entry);
    return {
      index,
      key: result.slug ?? `#${index}`,
      errors: result.errors,
      warnings: result.warnings,
    };
  });

  const slugOwners = new Map();
  const youtubeOwners = new Map();
  catalogue.forEach((entry, index) => {
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      return;
    }
    if (typeof entry.slug === 'string') {
      if (slugOwners.has(entry.slug)) {
        results[index].errors.push(
          `duplicate slug "${entry.slug}" (first defined by entry #${slugOwners.get(entry.slug)})`,
        );
      } else {
        slugOwners.set(entry.slug, index);
      }
    }
    if (typeof entry.youtubeId === 'string') {
      if (youtubeOwners.has(entry.youtubeId)) {
        results[index].errors.push(
          `duplicate youtubeId "${entry.youtubeId}" (first defined by entry #${youtubeOwners.get(entry.youtubeId)})`,
        );
      } else {
        youtubeOwners.set(entry.youtubeId, index);
      }
    }
  });

  const referencedPosters = new Set(
    catalogue
      .filter(
        (entry) =>
          entry !== null && typeof entry === 'object' && !Array.isArray(entry),
      )
      .map((entry) => entry.poster)
      .filter((poster) => typeof poster === 'string'),
  );
  let posterFiles;
  try {
    posterFiles = readdirSync(POSTERS_DIR, { withFileTypes: true })
      .filter((dirent) => dirent.isFile())
      .map((dirent) => dirent.name);
  } catch {
    posterFiles = [];
  }
  const orphanWarnings = posterFiles
    .map((file) => `assets/images/posters/${file}`)
    .filter((path) => !referencedPosters.has(path))
    .map((path) => `poster file "${path}" is not referenced by any entry`);
  if (orphanWarnings.length > 0) {
    results.push({
      index: Number.POSITIVE_INFINITY,
      key: '#catalogue',
      errors: [],
      warnings: orphanWarnings,
    });
  }

  const groups = new Map();
  for (const result of results) {
    if (!groups.has(result.key)) {
      groups.set(result.key, { errors: [], warnings: [] });
    }
    const group = groups.get(result.key);
    group.errors.push(...result.errors);
    group.warnings.push(...result.warnings);
  }

  let errorCount = 0;
  let warningCount = 0;
  for (const [key, group] of groups) {
    if (group.errors.length === 0 && group.warnings.length === 0) {
      continue;
    }
    console.log(key);
    for (const error of group.errors) {
      console.log(`  ERROR: ${error}`);
      errorCount += 1;
    }
    for (const warning of group.warnings) {
      console.log(`  WARNING: ${warning}`);
      warningCount += 1;
    }
  }
  console.log(
    `validate: ${catalogue.length} ${catalogue.length === 1 ? 'entry' : 'entries'}, ${errorCount} ${errorCount === 1 ? 'error' : 'errors'}, ${warningCount} ${warningCount === 1 ? 'warning' : 'warnings'}`,
  );

  process.exit(errorCount > 0 ? 1 : 0);
}

main();
