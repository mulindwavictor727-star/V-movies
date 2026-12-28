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
import { onMediaChange, replaceChildren } from './dom.js';
import { genreSlug } from './genre-slug.js';

const ROW_LIMIT = 8;
const HERO_GENRE_LIMIT = 3;

/**
 * Moves the hero details block to match the Stitch layout: inside the stage
 * overlay on desktop, below the stage on mobile.
 * @param {HTMLElement} stage - The hero stage element.
 * @param {HTMLElement} overlay - The overlay content column inside the stage.
 * @param {HTMLElement} details - The description and actions block.
 */
function placeHeroDetails(stage, overlay, details) {
  const desktop = window.matchMedia('(min-width: 768px)');
  const place = () => {
    if (desktop.matches) {
      overlay.append(details);
    } else {
      stage.insertAdjacentElement('afterend', details);
    }
  };
  place();
  onMediaChange(desktop, place);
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
  const href = `/movie/${encodeURIComponent(slug)}/`;

  const stage = section.querySelector('.homepage-hero__stage');
  const overlay = section.querySelector('.homepage-hero__overlay');
  const details = section.querySelector('.homepage-hero__details');
  const fallback = stage
    ? stage.querySelector('.homepage-hero__fallback')
    : null;

  if (stage) {
    const heroImage = stage.querySelector('.homepage-hero__image');
    if (heroImage) {
      heroImage.remove();
    }
  }
  if (fallback) {
    fallback.textContent = title;
  }
  if (stage && typeof movie.poster === 'string' && movie.poster) {
    const img = document.createElement('img');
    img.className = 'movie-card__poster-img homepage-hero__image';
    img.src = movie.poster;
    img.alt = title ? `${title} poster` : 'Movie poster';
    img.decoding = 'async';
    img.fetchPriority = 'high';
    img.addEventListener('error', () => {
      img.classList.add('movie-card__poster-img--hidden');
    });
    stage.append(img);
  }

  if (stage && overlay && details) {
    placeHeroDetails(stage, overlay, details);
  }

  const year = movie.year ? String(movie.year) : '';
  const eyebrow = document.getElementById('hero-eyebrow');
  if (eyebrow) {
    eyebrow.textContent = year
      ? `Featured Selection · ${year}`
      : 'Featured Selection';
  }

  const titleEl = document.getElementById('hero-title');
  if (titleEl) {
    titleEl.textContent = title;
  }

  const description =
    typeof movie.description === 'string' ? movie.description.trim() : '';
  const descriptionEl = document.getElementById('hero-description');
  if (descriptionEl) {
    descriptionEl.textContent = description;
    descriptionEl.hidden = !description;
  }

  const genres = heroGenresText(movie);
  const metaEl = document.getElementById('hero-meta');
  if (metaEl) {
    metaEl.textContent = genres;
    metaEl.hidden = !genres;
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
    chip.href = `/genre/${genreSlug(genre)}/`;
    chip.textContent = genre;
    return chip;
  });
  replaceChildren(group, ...chips);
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
  replaceChildren(row, ...cards);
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
