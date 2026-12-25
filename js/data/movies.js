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
 * Lists movies sorted by `dateAdded` descending. Entries with a missing or
 * unparseable date sort after all valid dates, preserving file order among
 * themselves and among equal dates.
 * @param {number} [limit=8] Maximum number of entries to return.
 * @returns {Promise<object[]>} Recently added movies, newest first.
 */
export async function getRecentlyAdded(limit = 8) {
  const movies = await load();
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
    .slice(0, limit)
    .map((entry) => entry.movie);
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

export async function search(query) {
  const movies = await load();
  const needle = String(query || '')
    .trim()
    .toLowerCase();
  if (!needle) {
    return movies;
  }
  return movies.filter((movie) => {
    const haystack = [
      movie.title,
      movie.originalTitle,
      movie.language,
      movie.translation,
      ...(Array.isArray(movie.genres) ? movie.genres : []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(needle);
  });
}

export function hasLoadError() {
  return loadError;
}
