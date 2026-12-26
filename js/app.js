/* Homepage logic: renders the catalogue grid from data/movies.json. */

import { getAll, hasLoadError } from './data/movies.js';
import { createMovieCard } from './movie-card.js';
import { renderHomepageSections } from './homepage.js';
import { mountFlowField } from './flow-field.js';

const EMPTY_MESSAGE = 'No movies in the catalogue yet.';
const ERROR_MESSAGE =
  'The catalogue could not be loaded. Please try again later.';

function showStateMessage(message, text) {
  message.hidden = false;
  message.textContent = text;
}

async function init() {
  const grid = document.getElementById('catalogue-grid');
  const message = document.getElementById('catalogue-message');
  if (!grid || !message) {
    return;
  }

  await renderHomepageSections();

  /* Mount after load so the canvas raster never competes with the hero
     image for the critical rendering path. */
  const mountField = () => {
    const main = document.getElementById('main-content');
    if (main) {
      mountFlowField(main);
    }
  };
  if (document.readyState === 'complete') {
    mountField();
  } else {
    window.addEventListener('load', mountField, { once: true });
  }

  const movies = await getAll();
  if (hasLoadError()) {
    showStateMessage(message, ERROR_MESSAGE);
    return;
  }
  if (movies.length === 0) {
    showStateMessage(message, EMPTY_MESSAGE);
    return;
  }

  const cards = movies
    .map((movie) => createMovieCard(movie))
    .filter((card) => card !== null);
  if (cards.length === 0) {
    showStateMessage(message, EMPTY_MESSAGE);
    return;
  }
  grid.replaceChildren(...cards);
}

init();
