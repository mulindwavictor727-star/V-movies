/* Homepage logic: renders the catalogue grid from data/movies.json. */

import { getSortedByDateAdded, hasLoadError } from './data/movies.js';
import { createMovieCard } from './movie-card.js';
import { renderHomepageSections } from './homepage.js';
import { replaceChildren } from './dom.js';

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

  /* A failure in the optional homepage sections must not take the
     catalogue grid down with it. */
  try {
    await renderHomepageSections();
  } catch (error) {
    console.error('Failed to render homepage sections:', error);
  }

  const movies = await getSortedByDateAdded();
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
  replaceChildren(grid, ...cards);
}

init();
