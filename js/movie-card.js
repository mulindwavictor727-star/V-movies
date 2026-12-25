/* Reusable movie card renderer. Builds the .movie-card markup contract
 * documented in assets/stitch_v_movies_platform_mockups/design.md. */

/**
 * Creates a movie card element for one catalogue entry.
 * @param {object} movie - A movie object from data/movies.json.
 * @param {string} movie.slug - Kebab case slug used in the details link.
 * @param {string} [movie.title] - Display title.
 * @param {string[]} [movie.genres] - Genre names for the meta line.
 * @param {number} [movie.year] - Release year for the meta line.
 * @param {string} [movie.language] - Language for the meta line.
 * @param {string} [movie.poster] - Poster path; empty shows the fallback tile.
 * @returns {HTMLAnchorElement | null} The card anchor, or null for a falsy entry.
 */
export function createMovieCard(movie) {
  if (!movie) {
    return null;
  }

  const title = typeof movie.title === 'string' ? movie.title.trim() : '';
  const meta = [
    Array.isArray(movie.genres) && movie.genres.length > 0
      ? movie.genres.join(', ')
      : '',
    movie.year ? String(movie.year) : '',
    typeof movie.language === 'string' ? movie.language : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const card = document.createElement('a');
  card.className = 'movie-card';
  card.href = `movie.html?slug=${encodeURIComponent(movie.slug)}`;

  const poster = document.createElement('span');
  poster.className = 'movie-card__poster';

  const fallback = document.createElement('span');
  fallback.className = 'movie-card__poster-fallback type-body-md';
  fallback.textContent = title;

  poster.append(fallback);

  if (typeof movie.poster === 'string' && movie.poster) {
    const img = document.createElement('img');
    img.className = 'movie-card__poster-img';
    img.src = movie.poster;
    img.alt = title ? `${title} poster` : 'Movie poster';
    img.width = 300;
    img.height = 450;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => {
      img.classList.add('movie-card__poster-img--hidden');
    });
    poster.append(img);
  }

  card.append(poster);

  const body = document.createElement('span');
  body.className = 'movie-card__body';

  const cardTitle = document.createElement('span');
  cardTitle.className = 'movie-card__title type-title-md';
  cardTitle.textContent = title;

  const cardMeta = document.createElement('span');
  cardMeta.className = 'movie-card__meta type-body-sm';
  cardMeta.textContent = meta;

  body.append(cardTitle, cardMeta);
  card.append(body);

  return card;
}
