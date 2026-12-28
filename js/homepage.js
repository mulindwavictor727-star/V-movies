/* Homepage sections: featured hero, genre shortcuts, Trending Now and
 * Recently Added rows, rendered above the catalogue grid. Every section
 * stays hidden until the catalogue resolves and has content for it. */

import {
  getFeaturedRotation,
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
const HOUR_MS = 3600000;
const HERO_FADE_MS = 350;
/* Evaluated once at page load per spec 0013; the class is never added
   when the visitor prefers reduced motion. */
const REDUCED_MOTION = window.matchMedia(
  '(prefers-reduced-motion: reduce)',
).matches;

/**
 * Computes which rotation pool entry the hero shows at an instant: the
 * pool index for the current clock hour, wrapping modulo the pool size.
 * @param {number} nowMs - Milliseconds since epoch.
 * @param {number} poolSize - Number of movies in the rotation pool.
 * @returns {number} Pool index in [0, poolSize); 0 when poolSize < 1.
 */
export function heroSlotAt(nowMs, poolSize) {
  if (poolSize < 1) {
    return 0;
  }
  return Math.floor(nowMs / HOUR_MS) % poolSize;
}

/**
 * Milliseconds until the next clock hour boundary, the moment the hero
 * slot may advance.
 * @param {number} nowMs - Milliseconds since epoch.
 * @returns {number} Milliseconds until the next hour boundary; 0 exactly on a boundary.
 */
export function msUntilNextHour(nowMs) {
  const remainder = nowMs % HOUR_MS;
  return remainder === 0 ? 0 : HOUR_MS - remainder;
}

/**
 * Subscribes the hero details placement once per page load and returns the
 * reposition function. Swaps call the returned function so hourly rotation
 * never accumulates media query listeners.
 * @param {HTMLElement} stage - The hero stage element.
 * @param {HTMLElement} overlay - The overlay content column inside the stage.
 * @param {HTMLElement} details - The description and actions block.
 * @returns {() => void} Reposition function safe to call on every swap.
 */
function watchHeroDetailsPlacement(stage, overlay, details) {
  const desktop = window.matchMedia('(min-width: 768px)');
  const place = () => {
    /* Skip the move when the block is already correctly placed: append()
       and insertAdjacentElement() reparent the node even in place, which
       drops keyboard focus from links inside it on every hero swap. */
    if (desktop.matches) {
      if (details.parentElement !== overlay) {
        overlay.append(details);
      }
    } else if (details.previousElementSibling !== stage) {
      stage.insertAdjacentElement('afterend', details);
    }
  };
  place();
  onMediaChange(desktop, place);
  return place;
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
 * Renders one rotation pool movie into the hero, updating every field in
 * place so keyboard focus and link targets survive the swap.
 * @param {object} movie - The rotation pool entry for the current slot.
 * @param {(() => void) | undefined} placeDetails - Reposition function from
 *   watchHeroDetailsPlacement; swaps reuse it without subscribing again.
 */
function renderHero(movie, placeDetails) {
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

  if (stage && overlay && details && placeDetails) {
    placeDetails();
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
 * Drives the hourly hero rotation for one resolved pool. Computes the slot
 * for the current instant, repaints in place when it changes, and keeps at
 * most one boundary timer active. Visibility, focus, and back forward cache
 * restores resync the slot so a throttled timer cannot leave a stale movie
 * on screen; a resync only swaps when the slot actually differs.
 * @param {object[]} pool - Rotation pool from getFeaturedRotation().
 * @param {(() => void) | undefined} placeDetails - Reposition function shared by every swap.
 * @param {number} initialSlot - Slot the hero was just rendered with, so the
 *   displayed slot always matches what is on screen.
 */
function startHeroRotation(pool, placeDetails, initialSlot) {
  const section = document.getElementById('hero-section');
  if (!section || pool.length < 2) {
    return;
  }

  let displayedSlot = initialSlot;
  let rotationTimer;
  let fadeTimer;

  const swapTo = (slot) => {
    const movie = pool[slot];
    if (REDUCED_MOTION) {
      renderHero(movie, placeDetails);
      return;
    }
    section.classList.add('homepage-hero--transitioning');
    if (fadeTimer) {
      clearTimeout(fadeTimer);
    }
    fadeTimer = setTimeout(() => {
      fadeTimer = undefined;
      renderHero(movie, placeDetails);
      section.classList.remove('homepage-hero--transitioning');
    }, HERO_FADE_MS);
  };

  /* Every resync clears and re-arms the boundary timer with a freshly
     computed delay, so a device clock change cannot leave a stale timer
     firing at the wrong time. At most one rotation timer is active. */
  const resync = () => {
    clearTimeout(rotationTimer);
    rotationTimer = setTimeout(resync, msUntilNextHour(Date.now()));
    const slot = heroSlotAt(Date.now(), pool.length);
    if (slot === displayedSlot) {
      return;
    }
    displayedSlot = slot;
    swapTo(slot);
  };

  resync();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      resync();
    }
  });
  window.addEventListener('focus', resync);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      resync();
    }
  });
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

  const [pool, genres, trending, recentlyAdded] = await Promise.all([
    getFeaturedRotation(),
    getGenres(),
    getTrending(),
    getRecentlyAdded(ROW_LIMIT),
  ]);

  if (hasLoadError()) {
    return;
  }

  const section = document.getElementById('hero-section');
  const stage = section ? section.querySelector('.homepage-hero__stage') : null;
  const overlay = section
    ? section.querySelector('.homepage-hero__overlay')
    : null;
  const details = section
    ? section.querySelector('.homepage-hero__details')
    : null;
  const placeDetails =
    stage && overlay && details
      ? watchHeroDetailsPlacement(stage, overlay, details)
      : undefined;

  if (pool.length > 0) {
    const slot = heroSlotAt(Date.now(), pool.length);
    renderHero(pool[slot], placeDetails);
    startHeroRotation(pool, placeDetails, slot);
  }
  renderGenreChips(genres);
  renderMovieRow(
    'trending-section',
    'trending-row',
    trending.slice(0, ROW_LIMIT),
  );
  renderMovieRow('recently-added-section', 'recently-added-row', recentlyAdded);
}
