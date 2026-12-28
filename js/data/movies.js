/* Catalogue loader: the only module that fetches data/movies.json.
 * Caches the parsed array in memory and exposes accessors. */

const CATALOGUE_URL = 'data/movies.json';

let cache = null;
let pending = null;
let loadError = false;

function load() {
  if (cache) {
    return Promise.resolve(cache);
  }
  if (!pending) {
    pending = (async () => {
      try {
        const response = await fetch(CATALOGUE_URL);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const movies = await response.json();
        cache = Array.isArray(movies) ? movies : [];
        return cache;
      } catch (error) {
        loadError = true;
        console.error('Failed to load movie catalogue:', error);
        cache = [];
        return cache;
      } finally {
        pending = null;
      }
    })();
  }
  return pending;
}

/**
 * @returns {Promise<object[]>} Every catalogue entry in file order.
 */
export async function getAll() {
  return load();
}

/**
 * Parses a movie's dateAdded field into a timestamp.
 * @param {object} movie - A movie object from the catalogue.
 * @returns {number | undefined} Milliseconds since epoch, or undefined when missing or unparseable.
 */
function parseDateAdded(movie) {
  if (!movie || typeof movie.dateAdded !== 'string') {
    return undefined;
  }
  const time = Date.parse(movie.dateAdded);
  return Number.isNaN(time) ? undefined : time;
}

/**
 * Picks the hero movie: the first entry with `featured: true` in file order,
 * else the entry with the newest valid `dateAdded`, else the first entry so
 * the hero is never bare while the catalogue has movies.
 * @returns {Promise<object | null>} The hero movie, or null when the catalogue is empty.
 */
export async function getFeatured() {
  const movies = await load();
  const flagged = movies.find((movie) => movie && movie.featured === true);
  if (flagged) {
    return flagged;
  }
  let newest;
  let newestTime = Number.NEGATIVE_INFINITY;
  for (const movie of movies) {
    const time = parseDateAdded(movie);
    if (time !== undefined && time > newestTime) {
      newestTime = time;
      newest = movie;
    }
  }
  return newest || movies[0] || null;
}

/**
 * Lists every entry flagged `trending: true`, in catalogue file order.
 * @returns {Promise<object[]>} Trending movies; empty when none are flagged.
 */
export async function getTrending() {
  const movies = await load();
  return movies.filter((movie) => movie && movie.trending === true);
}

/**
 * Sorts catalogue entries by `dateAdded` descending. Entries with a missing
 * or unparseable date sort after all valid dates, preserving file order
 * among themselves and among equal dates.
 * @param {object[]} movies - Catalogue entries in file order.
 * @returns {object[]} New array, newest first.
 */
function sortByDateAdded(movies) {
  return movies
    .map((movie, index) => ({ movie, index, time: parseDateAdded(movie) }))
    .sort((a, b) => {
      if (a.time === undefined && b.time === undefined) {
        return a.index - b.index;
      }
      if (a.time === undefined) {
        return 1;
      }
      if (b.time === undefined) {
        return -1;
      }
      return b.time - a.time || a.index - b.index;
    })
    .map((entry) => entry.movie);
}

/**
 * Lists every catalogue entry sorted by `dateAdded` descending, the shared
 * "newest first" ordering used by the hero fallback, Recently Added, and the
 * homepage catalogue grid.
 * @returns {Promise<object[]>} All entries, newest first.
 */
export async function getSortedByDateAdded() {
  return sortByDateAdded(await load());
}

/**
 * Lists movies sorted by `dateAdded` descending. Entries with a missing or
 * unparseable date sort after all valid dates, preserving file order among
 * themselves and among equal dates.
 * @param {number} [limit=8] Maximum number of entries to return.
 * @returns {Promise<object[]>} Recently added movies, newest first.
 */
export async function getRecentlyAdded(limit = 8) {
  return (await getSortedByDateAdded()).slice(0, limit);
}

const ROTATION_FALLBACK_LIMIT = 8;

/**
 * Lists the hero rotation pool: every entry flagged `featured: true` in
 * file order. When nothing is flagged, falls back to up to 8 entries by the
 * shared newest first ordering so the hero still rotates.
 * @returns {Promise<object[]>} Rotation pool entries; empty when the catalogue is empty.
 */
export async function getFeaturedRotation() {
  const movies = await load();
  const flagged = movies.filter((movie) => movie && movie.featured === true);
  if (flagged.length > 0) {
    return flagged;
  }
  return sortByDateAdded(movies).slice(0, ROTATION_FALLBACK_LIMIT);
}

/**
 * Collects the unique genre names across the catalogue. Deduplication is case
 * insensitive and keeps the casing of first encounter; names are sorted with
 * `localeCompare`.
 * @returns {Promise<string[]>} Sorted unique genre names; empty when the catalogue has none.
 */
export async function getGenres() {
  const movies = await load();
  const seen = new Map();
  for (const movie of movies) {
    if (!movie || !Array.isArray(movie.genres)) {
      continue;
    }
    for (const genre of movie.genres) {
      if (typeof genre !== 'string') {
        continue;
      }
      const name = genre.trim();
      if (!name) {
        continue;
      }
      const key = name.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, name);
      }
    }
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

/**
 * Counts how many catalogue entries carry each genre. Names are deduplicated
 * case insensitively keeping the casing of first encounter, matching
 * getGenres(); a movie listing the same genre twice in different casings
 * counts once. Sorted with `localeCompare`.
 * @returns {Promise<Array<{ name: string, count: number }>>} Genre names with film counts.
 */
export async function getGenreCounts() {
  const movies = await load();
  const byKey = new Map();
  for (const movie of movies) {
    if (!movie || !Array.isArray(movie.genres)) {
      continue;
    }
    const keys = new Set();
    for (const genre of movie.genres) {
      if (typeof genre !== 'string') {
        continue;
      }
      const name = genre.trim();
      if (!name) {
        continue;
      }
      const key = name.toLowerCase();
      if (keys.has(key)) {
        continue;
      }
      keys.add(key);
      const entry = byKey.get(key);
      if (entry) {
        entry.count += 1;
      } else {
        byKey.set(key, { name, count: 1 });
      }
    }
  }
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Lists every entry carrying the given genre. Matching is case insensitive
 * on trimmed genre names; a multi genre movie appears under each of its
 * genres. Results keep catalogue file order.
 * @param {string} genre - Genre name to match.
 * @returns {Promise<object[]>} Movies carrying the genre; empty for a blank or unmatched name.
 */
export async function getMoviesByGenre(genre) {
  const movies = await load();
  const needle = typeof genre === 'string' ? genre.trim().toLowerCase() : '';
  if (!needle) {
    return [];
  }
  return movies.filter(
    (movie) =>
      movie &&
      Array.isArray(movie.genres) &&
      movie.genres.some(
        (entry) =>
          typeof entry === 'string' && entry.trim().toLowerCase() === needle,
      ),
  );
}

export async function getBySlug(slug) {
  const movies = await load();
  return movies.find((movie) => movie.slug === slug) || null;
}

/**
 * Normalizes text for search matching: NFD decomposition, combining marks
 * stripped, lowercased. Folds case and diacritics; punctuation stays literal.
 * @param {unknown} value - Raw field or query value.
 * @returns {string} Normalized searchable text.
 */
function normalizeSearchText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
}

/**
 * Splits a query into normalized search terms on whitespace.
 * @param {unknown} query - Raw query text.
 * @returns {string[]} Nonempty normalized terms; empty for blank queries.
 */
function searchTerms(query) {
  return normalizeSearchText(query).split(/\s+/).filter(Boolean);
}

/**
 * Precomputes the normalized searchable fields of one movie: title and
 * originalTitle (tier 1), each genres entry (tier 2), language and
 * translation (tier 3), plus all of them joined for the substring test.
 * @param {object} movie - A movie object from the catalogue.
 * @returns {{ titleFields: string[], genreFields: string[], combined: string }} Normalized field groups.
 */
function movieSearchFields(movie) {
  const strings = (value) => (typeof value === 'string' ? [value] : []);
  /* Array.prototype.flatMap is ES2019 and missing on older mobile
     Safari, so flatten with reduce and concat instead. */
  const collect = (values) =>
    values.reduce((all, value) => all.concat(strings(value)), []);
  const titleFields = collect([movie.title, movie.originalTitle]).map(
    normalizeSearchText,
  );
  const genreFields = collect(
    Array.isArray(movie.genres) ? movie.genres : [],
  ).map(normalizeSearchText);
  const languageFields = collect([movie.language, movie.translation]).map(
    normalizeSearchText,
  );
  const combined = [...titleFields, ...genreFields, ...languageFields].join(
    ' ',
  );
  return { titleFields, genreFields, languageFields, combined };
}

/**
 * Scores one term against a movie's normalized fields: 1 for title or
 * originalTitle, 2 for any genres entry, 3 for language or translation.
 * A term that only matches across a field boundary in the joined text
 * shares the weakest tier.
 * @param {string} term - Normalized query term.
 * @param {{ titleFields: string[], genreFields: string[], languageFields: string[] }} fields - Normalized field groups.
 * @returns {number} Relevance tier, lower is stronger.
 */
function termTier(term, fields) {
  if (fields.titleFields.some((field) => field.includes(term))) {
    return 1;
  }
  if (fields.genreFields.some((field) => field.includes(term))) {
    return 2;
  }
  return 3;
}

/**
 * Searches the catalogue by free text. The query splits on whitespace and
 * every term must appear as a substring of the movie's combined normalized
 * searchable text (title, originalTitle, genres, language, translation).
 * Results sort by relevance tier ascending, then catalogue file order; a
 * movie's tier is the weakest tier any single term needed.
 * @param {string} query - Free text query.
 * @returns {Promise<object[]>} Matching movies; empty for blank queries and on load failure.
 */
export async function search(query) {
  const movies = await load();
  const terms = searchTerms(query);
  if (terms.length === 0) {
    return [];
  }
  return movies
    .map((movie, index) => ({
      movie,
      index,
      fields: movie ? movieSearchFields(movie) : undefined,
    }))
    .filter(
      (entry) =>
        entry.fields &&
        terms.every((term) => entry.fields.combined.includes(term)),
    )
    .map((entry) => ({
      movie: entry.movie,
      index: entry.index,
      tier: Math.max(...terms.map((term) => termTier(term, entry.fields))),
    }))
    .sort((a, b) => a.tier - b.tier || a.index - b.index)
    .map((entry) => entry.movie);
}

export function hasLoadError() {
  return loadError;
}
