/* Categories page: genre tiles plus the selected collection's movie grid.
 * Reads ?genre= (the link contract from spec 0006); a missing or blank param
 * defaults to the first genre alphabetically, and an unmatched param shows
 * a graceful empty state with no tile selected. */

import {
  getGenreCounts,
  getMoviesByGenre,
  hasLoadError,
} from './data/movies.js';
import { createMovieCard } from './movie-card.js';

const ERROR_MESSAGE =
  'The catalogue could not be loaded. Please try again later.';
const EMPTY_MESSAGE = 'No movies in the catalogue yet.';

/**
 * Reads the requested genre from the URL.
 * @returns {string} The trimmed ?genre= value, or empty when absent.
 */
function requestedGenre() {
  const param = new URLSearchParams(window.location.search).get('genre');
  return typeof param === 'string' ? param.trim() : '';
}

/**
 * Finds the canonical catalogue spelling of a requested genre.
 * @param {Array<{ name: string, count: number }>} counts - Genre counts from getGenreCounts().
 * @param {string} requested - Raw requested genre name.
 * @returns {string | undefined} The canonical genre name, or undefined when unmatched.
 */
function canonicalGenre(counts, requested) {
  const needle = requested.toLowerCase();
  return counts.find((entry) => entry.name.toLowerCase() === needle)?.name;
}

/**
 * Renders one tile per genre, marking the selected one.
 * @param {Array<{ name: string, count: number }>} counts - Genre counts from getGenreCounts().
 * @param {string | undefined} selected - Canonical name of the selected genre.
 */
function renderGenreTiles(counts, selected) {
  const section = document.getElementById('explore-section');
  const grid = document.getElementById('genre-grid');
  const label = document.getElementById('genre-count-label');
  if (!section || !grid || counts.length === 0) {
    return;
  }

  if (label) {
    const total = counts.length;
    label.textContent = `${total} Curated Collection${total === 1 ? '' : 's'}`;
  }

  const tiles = counts.map((entry) => {
    const isSelected = entry.name === selected;
    const tile = document.createElement('a');
    tile.className = `genre-tile${isSelected ? ' genre-tile--selected' : ''}`;
    tile.href = `categories.html?genre=${encodeURIComponent(entry.name)}`;
    if (isSelected) {
      tile.setAttribute('aria-current', 'true');
    }

    const name = document.createElement('span');
    name.className = 'genre-tile__name type-title-md';
    name.textContent = entry.name;

    const count = document.createElement('span');
    count.className = 'genre-tile__count type-label-sm';
    const films = `${entry.count} film${entry.count === 1 ? '' : 's'}`;
    count.textContent = isSelected ? `Selected · ${films}` : films;

    tile.append(name, count);
    return tile;
  });
  grid.replaceChildren(...tiles);
  section.hidden = false;
}

/**
 * Shows a lone state message inside the movies section, hiding the heading
 * row and grid.
 * @param {string} message - Message text to display.
 */
function showMoviesMessage(message) {
  const section = document.getElementById('movies-section');
  const heading = section?.querySelector('.categories-movies__heading');
  const grid = document.getElementById('genre-movie-grid');
  const count = document.getElementById('movies-count');
  const messageEl = document.getElementById('genre-message');
  if (!section || !messageEl) {
    return;
  }
  if (heading) {
    heading.hidden = true;
  }
  section.removeAttribute('aria-labelledby');
  if (grid) {
    grid.replaceChildren();
  }
  if (count) {
    count.hidden = true;
  }
  messageEl.textContent = message;
  messageEl.hidden = false;
  section.hidden = false;
}

/**
 * Renders the selected genre's heading, count, and movie grid.
 * @param {string} genre - Display name for the collection.
 * @param {object[]} movies - Matching catalogue entries.
 * @param {string | undefined} unknown - The raw requested name when it matched no genre.
 */
function renderMoviesSection(genre, movies, unknown) {
  const section = document.getElementById('movies-section');
  const heading = document.getElementById('movies-heading');
  const headingRow = section?.querySelector('.categories-movies__heading');
  const grid = document.getElementById('genre-movie-grid');
  const count = document.getElementById('movies-count');
  const messageEl = document.getElementById('genre-message');
  if (!section || !heading || !grid || !messageEl) {
    return;
  }

  document.title = `${genre} | V Movies`;
  heading.textContent = `${genre} Cinema`;

  const cards = movies
    .map((movie) => createMovieCard(movie))
    .filter((card) => card !== null);

  if (unknown !== undefined || cards.length === 0) {
    const text =
      unknown !== undefined
        ? `No films found for "${unknown}".`
        : `No films in ${genre} yet.`;
    if (headingRow) {
      headingRow.hidden = true;
    }
    if (count) {
      count.hidden = true;
    }
    grid.replaceChildren();
    messageEl.textContent = text;
    messageEl.hidden = false;
  } else {
    if (headingRow) {
      headingRow.hidden = false;
    }
    if (count) {
      count.textContent = `Showing ${cards.length} title${cards.length === 1 ? '' : 's'}`;
      count.hidden = false;
    }
    messageEl.hidden = true;
    grid.replaceChildren(...cards);
  }
  section.hidden = false;
}

/**
 * Loads the catalogue, renders the genre tiles, then resolves the requested
 * genre (defaulting to the first alphabetically) and renders its movies.
 */
export async function renderCategoriesPage() {
  const counts = await getGenreCounts();
  if (hasLoadError()) {
    showMoviesMessage(ERROR_MESSAGE);
    return;
  }

  const requested = requestedGenre();
  const matched = requested ? canonicalGenre(counts, requested) : undefined;
  const selected = requested
    ? matched
    : counts.length > 0
      ? counts[0].name
      : undefined;

  renderGenreTiles(counts, selected);

  if (counts.length === 0) {
    showMoviesMessage(EMPTY_MESSAGE);
    return;
  }
  if (requested && !matched) {
    renderMoviesSection(requested, [], requested);
    return;
  }

  const movies = await getMoviesByGenre(selected);
  if (hasLoadError()) {
    showMoviesMessage(ERROR_MESSAGE);
    return;
  }
  renderMoviesSection(selected, movies);
}

renderCategoriesPage();
