/* Search page: live client side filtering of the catalogue.
 * Reads ?q= on load, renders the prompt, results, no matches, and error
 * states, and keeps the URL in sync through history.replaceState so
 * typing never spams the back button. The native GET form still works
 * with JavaScript disabled. */

import { getGenres, hasLoadError, search } from './data/movies.js';
import { createMovieCard } from './movie-card.js';
import { replaceChildren } from './dom.js';
import { genreSlug } from './genre-slug.js';

const ERROR_MESSAGE =
  'The catalogue could not be loaded. Please try again later.';
const DEBOUNCE_MS = 150;

const form = document.querySelector('.search-field');
const input = document.getElementById('site-search');
const clearButton = document.getElementById('search-clear');
const prompt = document.getElementById('search-prompt');
const promptChips = document.getElementById('search-prompt-chips');
const count = document.getElementById('search-count');
const grid = document.getElementById('search-grid');
const empty = document.getElementById('search-empty');
const emptyMessage = document.getElementById('search-empty-message');
const emptyClear = document.getElementById('search-empty-clear');
const error = document.getElementById('search-error');

if (
  !form ||
  !input ||
  !clearButton ||
  !prompt ||
  !promptChips ||
  !count ||
  !grid ||
  !empty ||
  !emptyMessage ||
  !emptyClear ||
  !error
) {
  throw new Error('Search page markup is incomplete.');
}

let requestId = 0;
let debounceTimer;

/**
 * Hides every results region state block.
 */
function hideAllStates() {
  prompt.hidden = true;
  count.hidden = true;
  grid.hidden = true;
  empty.hidden = true;
  error.hidden = true;
}

/**
 * Shows or hides the in field clear control based on the input value.
 */
function syncClearButton() {
  clearButton.hidden = input.value.trim() === '';
}

/**
 * Mirrors the current query into the URL without adding history entries.
 * A blank query drops the ?q= parameter entirely.
 * @param {string} query - Raw input value.
 */
function syncUrl(query) {
  const trimmed = query.trim();
  const url = trimmed
    ? `${window.location.pathname}?q=${encodeURIComponent(trimmed)}`
    : window.location.pathname;
  window.history.replaceState(null, '', url);
}

/**
 * Renders the prompt state: fixed copy plus one chip per catalogue genre.
 * @param {string[]} genres - Sorted unique genre names from getGenres().
 */
function renderPrompt(genres) {
  hideAllStates();
  const chips = genres.map((genre) => {
    const chip = document.createElement('a');
    chip.className = 'chip type-label-md';
    chip.href = `/genre/${genreSlug(genre)}/`;
    chip.textContent = genre;
    return chip;
  });
  replaceChildren(promptChips, ...chips);
  prompt.hidden = false;
}

/**
 * Renders the results state: count line plus one card per match.
 * @param {string} query - Trimmed query text for the count line.
 * @param {object[]} movies - Matching catalogue entries from search().
 */
function renderResults(query, movies) {
  hideAllStates();
  count.textContent = `Showing ${movies.length} result${movies.length === 1 ? '' : 's'} for "${query}"`;
  const cards = movies
    .map((movie) => createMovieCard(movie))
    .filter((card) => card !== null);
  replaceChildren(grid, ...cards);
  count.hidden = false;
  grid.hidden = false;
}

/**
 * Renders the no matches state: message naming the query plus clear and
 * browse actions.
 * @param {string} query - Trimmed query text.
 */
function renderEmpty(query) {
  hideAllStates();
  emptyMessage.textContent = `No films found for "${query}".`;
  empty.hidden = false;
}

/**
 * Renders the catalogue load failure state.
 */
function renderError() {
  hideAllStates();
  error.textContent = ERROR_MESSAGE;
  error.hidden = false;
}

/**
 * Evaluates the current query and renders the matching state. Stale
 * evaluations (a newer keystroke already ran) are discarded.
 * @param {string} query - Raw input value.
 */
async function evaluate(query) {
  const id = ++requestId;
  const trimmed = query.trim();
  const [results, genres] = await Promise.all([search(query), getGenres()]);
  if (id !== requestId) {
    return;
  }
  if (hasLoadError()) {
    renderError();
    return;
  }
  if (!trimmed) {
    renderPrompt(genres);
    return;
  }
  if (results.length === 0) {
    renderEmpty(trimmed);
    return;
  }
  renderResults(trimmed, results);
}

/**
 * Applies the input value immediately: URL sync plus evaluation.
 */
function applyQuery() {
  syncUrl(input.value);
  void evaluate(input.value);
}

/**
 * Empties the input, drops ?q= from the URL, restores the prompt state,
 * and returns focus to the input.
 */
function clearSearch() {
  input.value = '';
  syncClearButton();
  applyQuery();
  input.focus();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  clearTimeout(debounceTimer);
  applyQuery();
});

input.addEventListener('input', () => {
  syncClearButton();
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(applyQuery, DEBOUNCE_MS);
});

clearButton.addEventListener('click', clearSearch);
emptyClear.addEventListener('click', clearSearch);

const initial = new URLSearchParams(window.location.search).get('q');
if (initial !== null) {
  input.value = initial;
}
syncClearButton();
void evaluate(input.value);
