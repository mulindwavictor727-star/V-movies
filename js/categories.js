/* Categories page: one tile per genre linking to its static
 * /genre/<slug>/ page. The old ?genre= in page selection moved to the
 * redirect in categories.html and the generated genre pages (spec 0010). */

import { getGenreCounts, hasLoadError } from './data/movies.js';
import { replaceChildren } from './dom.js';
import { genreSlug } from './genre-slug.js';

const ERROR_MESSAGE =
  'The catalogue could not be loaded. Please try again later.';
const EMPTY_MESSAGE = 'No movies in the catalogue yet.';

/**
 * Renders one tile per genre, linking to the genre's static page.
 * @param {Array<{ name: string, count: number }>} counts - Genre counts from getGenreCounts().
 */
function renderGenreTiles(counts) {
  const grid = document.getElementById('genre-grid');
  if (!grid) {
    return;
  }

  const tiles = counts.map((entry) => {
    const tile = document.createElement('a');
    tile.className = 'genre-tile';
    tile.href = `/genre/${genreSlug(entry.name)}/`;

    const name = document.createElement('span');
    name.className = 'genre-tile__name type-title-md';
    name.textContent = entry.name;

    const count = document.createElement('span');
    count.className = 'genre-tile__count type-label-sm';
    count.textContent = `${entry.count} film${entry.count === 1 ? '' : 's'}`;

    tile.append(name, count);
    return tile;
  });
  replaceChildren(grid, ...tiles);
}

/**
 * Shows a lone state message inside the page and hides the explore section.
 * @param {string} message - Message text to display.
 */
function showMessage(message) {
  const section = document.getElementById('explore-section');
  const messageEl = document.getElementById('categories-message');
  if (section) {
    section.hidden = true;
  }
  if (messageEl) {
    messageEl.textContent = message;
    messageEl.hidden = false;
  }
}

/**
 * Loads the catalogue and renders the genre tiles. On a catalogue load
 * failure or an empty catalogue a state message is shown instead.
 */
export async function renderCategoriesPage() {
  const counts = await getGenreCounts();
  if (hasLoadError()) {
    showMessage(ERROR_MESSAGE);
    return;
  }
  if (counts.length === 0) {
    showMessage(EMPTY_MESSAGE);
    return;
  }

  const section = document.getElementById('explore-section');
  const label = document.getElementById('genre-count-label');
  if (label) {
    const total = counts.length;
    label.textContent = `${total} Curated Collection${total === 1 ? '' : 's'}`;
  }
  renderGenreTiles(counts);
  if (section) {
    section.hidden = false;
  }
}

renderCategoriesPage();
