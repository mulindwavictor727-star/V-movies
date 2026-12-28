/* Click to load YouTube player for generated movie pages.
 * Reads data-youtube-id and data-title from each .movie-player element,
 * injects the IFrame API on first click, and shows the fallback panel on
 * failure or timeout. No YouTube request happens before activation. */

import { replaceChildren } from './dom.js';

const FALLBACK_MESSAGE = "This video can't be played here.";
const WATCH_ON_YOUTUBE_TEXT = 'Watch on YouTube';
const BACK_LINK_TEXT = 'Back to the catalogue';
const API_TIMEOUT_MS = 10000;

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

function buildFallbackPanel(youtubeId) {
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
      `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`,
      { external: true },
    ),
    createLink(BACK_LINK_TEXT, '/'),
  );
  return panel;
}

/**
 * Wires the click to load behavior onto one generated player.
 * @param {HTMLElement} playerBox - The .movie-player element carrying data-youtube-id.
 */
function enhancePlayer(playerBox) {
  const youtubeId = playerBox.dataset.youtubeId;
  if (!youtubeId) {
    return;
  }

  const playButton = playerBox.querySelector('.movie-player__play');
  const status = playerBox.querySelector('.movie-player__status');
  const detailsPlayButton = document.querySelector('.movie-details__play');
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
    const panel = buildFallbackPanel(youtubeId);
    replaceChildren(playerBox, panel);
    panel.focus();
  }

  function mountPlayer(YT) {
    if (state.mode !== 'loading') {
      return;
    }
    const mount = document.createElement('div');
    mount.className = 'movie-player__embed';
    replaceChildren(playerBox, mount);
    try {
      new YT.Player(mount, {
        videoId: youtubeId,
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
    if (playButton) {
      playButton.disabled = true;
    }
    if (detailsPlayButton) {
      detailsPlayButton.disabled = true;
    }
    if (status) {
      status.hidden = false;
    }

    clearApiTimeout();
    apiTimeoutId = setTimeout(showFallback, API_TIMEOUT_MS);

    loadYouTubeApi().then(mountPlayer).catch(showFallback);
  }

  if (playButton) {
    playButton.addEventListener('click', startPlayer);
  }
  if (detailsPlayButton) {
    detailsPlayButton.addEventListener('click', startPlayer);
  }
}

for (const playerBox of document.querySelectorAll(
  '.movie-player[data-youtube-id]',
)) {
  enhancePlayer(playerBox);
}
