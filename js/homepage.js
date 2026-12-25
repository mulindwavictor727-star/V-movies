/* Homepage sections: featured hero, genre shortcuts, Trending Now and
 * Recently Added rows, rendered above the catalogue grid. Every section
 * stays hidden until the catalogue resolves and has content for it. */

import {
  getFeatured,
  getGenres,
  getRecentlyAdded,
  getTrending,
  hasLoadError,
} from './data/movies.js';
import { createMovieCard } from './movie-card.js';

const ROW_LIMIT = 8;
const HERO_GENRE_LIMIT = 3;

/**
 * Builds the hero poster frame reusing the movie card poster classes.
 * @param {object} movie - The featured movie entry.
 * @param {string} title - Trimmed display title.
 * @returns {HTMLSpanElement} The poster frame element.
 */
function createHeroPoster(movie, title) {
  const frame = document.createElement('span');
  frame.className = 'movie-card__poster homepage-hero__poster';

  const fallback = document.createElement('span');
  fallback.className = 'movie-card__poster-fallback type-body-md';
  fallback.textContent = title;
  frame.append(fallback);

  if (typeof movie.poster === 'string' && movie.poster) {
    const img = document.createElement('img');
    img.className = 'movie-card__poster-img';
    img.src = movie.poster;
    img.alt = title ? `${title} poster` : 'Movie poster';
    img.width = 480;
    img.height = 720;
    img.decoding = 'async';
    img.addEventListener('error', () => {
      img.classList.add('movie-card__poster-img--hidden');
    });
    frame.append(img);
  }

  return frame;
}

/**
 * Builds the comma separated genres meta text, capped at three names.
 * @param {object} movie - The featured movie entry.
 * @returns {string} Genres text such as "Comedy, Drama +2 more", or empty.
 */
function heroGenresText(movie) {
  if (!movie || !Array.isArray(movie.genres) || movie.genres.length === 0) {
    return '';
  }
  const names = movie.genres.filter((genre) => typeof genre === 'string');
  const shown = names.slice(0, HERO_GENRE_LIMIT).join(', ');
  const rest = names.length - HERO_GENRE_LIMIT;
  return rest > 0 ? `${shown} +${rest} more` : shown;
}

/**
 * Renders the featured hero into its section.
 * @param {object} movie - The featured movie entry from getFeatured().
 */
function renderHero(movie) {
  const section = document.getElementById('hero-section');
  if (!section || !movie) {
    return;
  }

  const title = typeof movie.title === 'string' ? movie.title.trim() : '';
  const slug = typeof movie.slug === 'string' ? movie.slug : '';
  const href = `movie.html?slug=${encodeURIComponent(slug)}`;

  const media = section.querySelector('.homepage-hero__media');
  if (media) {
    media.replaceChildren(createHeroPoster(movie, title));
  }

  const titleEl = document.getElementById('hero-title');
  if (titleEl) {
    titleEl.textContent = title;
  }

  const meta = [movie.year ? String(movie.year) : '', heroGenresText(movie)]
    .filter(Boolean)
    .join(' · ');
  const metaEl = document.getElementById('hero-meta');
  if (metaEl) {
    metaEl.textContent = meta;
  }

  for (const id of ['hero-watch', 'hero-details']) {
    const link = document.getElementById(id);
    if (link) {
      link.href = href;
    }
  }

  section.hidden = false;
}

/**
 * Renders one chip per unique genre, linking to the categories page.
 * @param {string[]} genres - Sorted unique genre names from getGenres().
 */
function renderGenreChips(genres) {
  const section = document.getElementById('genres-section');
  const group = document.getElementById('genre-chips');
  if (!section || !group || genres.length === 0) {
    return;
  }

  const chips = genres.map((genre) => {
    const chip = document.createElement('a');
    chip.className = 'chip type-label-md';
    chip.href = `categories.html?genre=${encodeURIComponent(genre)}`;
    chip.textContent = genre;
    return chip;
  });
  group.replaceChildren(...chips);
  section.hidden = false;
}

/**
 * Renders a horizontal row of movie cards into a section.
 * @param {string} sectionId - The section element id.
 * @param {string} rowId - The scroll row element id inside the section.
 * @param {object[]} movies - Movies to render, already capped.
 */
function renderMovieRow(sectionId, rowId, movies) {
  const section = document.getElementById(sectionId);
  const row = document.getElementById(rowId);
  if (!section || !row || movies.length === 0) {
    return;
  }

  const cards = movies
    .map((movie) => createMovieCard(movie))
    .filter((card) => card !== null);
  if (cards.length === 0) {
    return;
  }
  row.replaceChildren(...cards);
  section.hidden = false;
}

/**
 * Fetches the catalogue accessors and reveals every homepage section that
 * has content. On a catalogue load failure every section stays hidden and
 * the grid's own error message is the only output.
 */
export async function renderHomepageSections() {
  if (hasLoadError()) {
    return;
  }

  const [featured, genres, trending, recentlyAdded] = await Promise.all([
    getFeatured(),
    getGenres(),
    getTrending(),
    getRecentlyAdded(ROW_LIMIT),
  ]);

  if (hasLoadError()) {
    return;
  }
  renderHero(featured);
  renderGenreChips(genres);
  renderMovieRow(
    'trending-section',
    'trending-row',
    trending.slice(0, ROW_LIMIT),
  );
  renderMovieRow('recently-added-section', 'recently-added-row', recentlyAdded);
}
