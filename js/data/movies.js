/* Catalogue loader: the only module that fetches data/movies.json.
 * Caches the parsed array in memory and exposes accessors. */

const CATALOGUE_URL = 'data/movies.json';

let cache = null;
let loadError = false;

async function load() {
  if (cache) {
    return cache;
  }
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
  }
}

export async function getAll() {
  return load();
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
