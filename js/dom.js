/* DOM helpers with fallbacks for browsers that predate
 * Element.replaceChildren and MediaQueryList.addEventListener, which
 * covers older mobile Safari and Android WebViews. No polyfills: each
 * helper picks the older equivalent API when the modern one is absent. */

/**
 * Replaces every child of an element, matching Element.replaceChildren,
 * using APIs available on older browsers.
 * @param {Element} element - Parent element to clear and refill.
 * @param {...Node} nodes - Nodes to append after clearing.
 */
export function replaceChildren(element, ...nodes) {
  element.textContent = '';
  element.append(...nodes);
}

/**
 * Subscribes to a media query change event and returns an unsubscribe
 * function. Falls back to the legacy addEventListener pair on browsers
 * where MediaQueryList only exposes addListener and removeListener.
 * @param {MediaQueryList} query - The media query to watch.
 * @param {(event: MediaQueryListEvent) => void} handler - Change callback.
 * @returns {() => void} Function that removes the subscription.
 */
export function onMediaChange(query, handler) {
  if (typeof query.addEventListener === 'function') {
    query.addEventListener('change', handler);
    return () => query.removeEventListener('change', handler);
  }
  query.addListener(handler);
  return () => query.removeListener(handler);
}
