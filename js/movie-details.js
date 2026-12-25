/* Movie details page logic: reads ?slug= and renders the movie,
 * the click to load YouTube player, and the related movies row. */

import { getAll, getBySlug, hasLoadError } from './data/movies.js';
import { createMovieCard } from './movie-card.js';

const ERROR_MESSAGE =
  'The catalogue could not be loaded. Please try again later.';
const NOT_FOUND_TITLE = 'Movie not found';
const LOAD_ERROR_TITLE = 'Movie unavailable';
const BACK_LINK_TEXT = 'Back to the catalogue';
const FALLBACK_MESSAGE = "This video can't be played here.";
const WATCH_ON_YOUTUBE_TEXT = 'Watch on YouTube';
const LOADING_TEXT = 'Loading player…';
const RELATED_HEADING = 'Related movies';
const API_TIMEOUT_MS = 10000;
const SVG_NS = 'http://www.w3.org/2000/svg';

function createElement(tag, className) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  return node;
}

function createTextElement(tag, className, text) {
  const node = createElement(tag, className);
  node.textContent = text;
  return node;
}

function createLink(text, href, { external = false } = {}) {
  const link = createElement('a');
  link.className = 'btn btn--secondary type-label-lg';
  link.href = href;
  link.textContent = text;
  if (external) {
    link.target = '_blank';
    link.rel = 'noopener';
  }
  return link;
}

function renderState(main, heading, message) {
  const nodes = [createTextElement('h1', 'type-headline-lg', heading)];
  if (message) {
    nodes.push(createTextElement('p', 'state-message', message));
  }
  nodes.push(createLink(BACK_LINK_TEXT, 'index.html'));
  main.replaceChildren(...nodes);
}

function renderNotFound(main) {
  renderState(main, NOT_FOUND_TITLE, '');
}

function renderLoadError(main) {
  renderState(main, LOAD_ERROR_TITLE, ERROR_MESSAGE);
}

function createPlayIcon() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', 'currentColor');
  svg.classList.add('movie-player__play-icon');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M8 5v14l11-7z');
  svg.append(path);
  return svg;
}

function createPosterImage(movie, className, hiddenClass) {
  const img = document.createElement('img');
  img.className = className;
  img.src = movie.poster;
  img.alt = `${movie.title} poster`;
  img.width = 300;
  img.height = 450;
  img.decoding = 'async';
  img.loading = 'lazy';
  img.addEventListener('error', () => {
    img.classList.add(hiddenClass);
  });
  return img;
}

function buildMetaLine(movie) {
  const meta = createElement('p', 'movie-details__meta type-label-md');
  const items = [];
  if (movie.year) {
    items.push({ text: String(movie.year), accent: true });
  }
  if (Array.isArray(movie.genres) && movie.genres.length > 0) {
    items.push({ text: movie.genres.join(', '), accent: false });
  }
  if (movie.language) {
    items.push({ text: movie.language, accent: false });
  }
  if (movie.translation) {
    items.push({ text: movie.translation, accent: false });
  }
  items.forEach((item, index) => {
    if (index > 0) {
      meta.append(' · ');
    }
    const span = createElement(
      'span',
      `movie-details__meta-item${item.accent ? ' movie-details__meta-item--year' : ''}`,
    );
    span.textContent = item.text;
    meta.append(span);
  });
  return meta;
}

function buildPlayer(movie) {
  const playerBox = createElement('div', 'movie-player');
  const facade = createElement('div', 'movie-player__facade');

  if (movie.poster) {
    const posterImg = createPosterImage(
      movie,
      'movie-player__poster',
      'movie-player__poster--hidden',
    );
    facade.append(posterImg);
  }

  const playButton = createElement('button', 'movie-player__play');
  playButton.type = 'button';
  playButton.setAttribute('aria-label', `Play ${movie.title}`);
  playButton.append(createPlayIcon());
  facade.append(playButton);

  const status = createTextElement(
    'p',
    'movie-player__status type-label-sm',
    LOADING_TEXT,
  );
  status.hidden = true;
  facade.append(status);

  playerBox.append(facade);
  return { playerBox, facade, playButton, status };
}

function buildDetailsPoster(movie) {
  const frame = createElement('div', 'movie-details__poster');
  const fallback = createTextElement(
    'span',
    'movie-details__poster-fallback type-body-md',
    movie.title,
  );
  frame.append(fallback);
  if (movie.poster) {
    frame.append(
      createPosterImage(
        movie,
        'movie-details__poster-img',
        'movie-details__poster-img--hidden',
      ),
    );
  }
  return frame;
}

function buildFallbackPanel(movie) {
  const panel = createElement('div', 'movie-player__fallback');
  panel.setAttribute('role', 'alert');
  panel.tabIndex = -1;
  panel.append(
    createTextElement(
      'p',
      'movie-player__fallback-message type-body-md',
      FALLBACK_MESSAGE,
    ),
    createLink(
      WATCH_ON_YOUTUBE_TEXT,
      `https://www.youtube.com/watch?v=${encodeURIComponent(movie.youtubeId)}`,
      { external: true },
    ),
    createLink(BACK_LINK_TEXT, 'index.html'),
  );
  return panel;
}

function buildRelatedSection(relatedMovies) {
  if (relatedMovies.length === 0) {
    return null;
  }
  const section = createElement('section', 'movie-related');
  section.setAttribute('aria-labelledby', 'related-heading');
  const heading = createTextElement(
    'h2',
    'type-headline-md movie-related__heading',
    RELATED_HEADING,
  );
  heading.id = 'related-heading';
  const grid = createElement('div', 'movie-grid');
  relatedMovies.forEach((movie) => {
    const card = createMovieCard(movie);
    if (card) {
      grid.append(card);
    }
  });
  section.append(heading, grid);
  return section;
}

function renderMovie(main, movie) {
  document.title = `${movie.title} | V Movies`;

  const wrapper = createElement('div', 'movie-details');

  const player = buildPlayer(movie);
  const playerSection = createElement('section', 'movie-player-section');
  playerSection.setAttribute('aria-label', `Video player for ${movie.title}`);
  playerSection.append(player.playerBox);

  const grid = createElement('div', 'movie-details__grid');
  const info = createElement('div', 'movie-details__info');

  info.append(buildMetaLine(movie));
  info.append(createTextElement('h1', 'type-display-lg', movie.title));

  if (movie.description) {
    info.append(
      createTextElement(
        'p',
        'movie-details__description type-body-lg',
        movie.description,
      ),
    );
  }

  const detailsPlayButton = createTextElement(
    'button',
    'btn btn--primary type-label-lg movie-details__play',
    'Play Movie',
  );
  detailsPlayButton.type = 'button';
  info.append(detailsPlayButton);

  grid.append(buildDetailsPoster(movie), info);
  wrapper.append(playerSection, grid);

  const state = { mode: 'facade' };
  let ytApiPromise = null;
  let apiTimeoutId;

  function loadYouTubeApi() {
    if (window.YT && window.YT.Player) {
      return Promise.resolve(window.YT);
    }
    if (!ytApiPromise) {
      ytApiPromise = new Promise((resolve, reject) => {
        const previousReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          if (typeof previousReady === 'function') {
            previousReady();
          }
          if (window.YT && window.YT.Player) {
            resolve(window.YT);
          } else {
            reject(new Error('YouTube IFrame API unavailable'));
          }
        };
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.onerror = () => {
          reject(new Error('YouTube IFrame API script failed to load'));
        };
        document.head.appendChild(script);
      });
    }
    return ytApiPromise;
  }

  function clearApiTimeout() {
    if (apiTimeoutId !== undefined) {
      clearTimeout(apiTimeoutId);
      apiTimeoutId = undefined;
    }
  }

  function showFallback() {
    if (state.mode === 'fallback') {
      return;
    }
    clearApiTimeout();
    state.mode = 'fallback';
    const panel = buildFallbackPanel(movie);
    player.playerBox.replaceChildren(panel);
    panel.focus();
  }

  function mountPlayer(YT) {
    if (state.mode !== 'loading') {
      return;
    }
    const mount = document.createElement('div');
    mount.className = 'movie-player__embed';
    player.playerBox.replaceChildren(mount);
    try {
      new YT.Player(mount, {
        videoId: movie.youtubeId,
        host: 'https://www.youtube-nocookie.com',
        playerVars: {
          autoplay: 1,
          rel: 0,
          playsinline: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            clearApiTimeout();
            if (state.mode === 'loading') {
              state.mode = 'playing';
            }
          },
          onError: () => {
            showFallback();
          },
        },
      });
    } catch {
      showFallback();
    }
  }

  function startPlayer() {
    if (state.mode !== 'facade') {
      return;
    }
    state.mode = 'loading';
    player.playButton.disabled = true;
    detailsPlayButton.disabled = true;
    player.status.hidden = false;

    clearApiTimeout();
    apiTimeoutId = setTimeout(showFallback, API_TIMEOUT_MS);

    loadYouTubeApi().then(mountPlayer).catch(showFallback);
  }

  player.playButton.addEventListener('click', startPlayer);
  detailsPlayButton.addEventListener('click', startPlayer);

  main.replaceChildren(wrapper);
}

async function init() {
  const main = document.getElementById('main-content');
  if (!main) {
    return;
  }

  const slug = new URLSearchParams(window.location.search).get('slug');
  console.log('Slug from URL:', slug);
  const trimmedSlug = typeof slug === 'string' ? slug.trim() : '';
  console.log('Trimmed slug:', trimmedSlug);
  if (!trimmedSlug) {
    console.log('No slug, rendering not found');
    renderNotFound(main);
    return;
  }

  const movie = await getBySlug(trimmedSlug);
  console.log('Movie found:', movie);
  if (movie) {
    renderMovie(main, movie);
    const allMovies = await getAll();
    const movieGenres = Array.isArray(movie.genres) ? movie.genres : [];
    const relatedMovies = allMovies
      .filter(
        (entry) =>
          entry &&
          entry.slug !== movie.slug &&
          Array.isArray(entry.genres) &&
          entry.genres.some((genre) => movieGenres.includes(genre)),
      )
      .slice(0, 6);
    const relatedSection = buildRelatedSection(relatedMovies);
    if (relatedSection) {
      main.querySelector('.movie-details').append(relatedSection);
    }
    return;
  }

  if (hasLoadError()) {
    console.log('Load error, rendering load error state');
    renderLoadError(main);
  } else {
    console.log('Movie not found, rendering not found');
    renderNotFound(main);
  }
}

init();
