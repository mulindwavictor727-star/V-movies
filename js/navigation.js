/* Shared navigation behavior. */

import { mountFlowField } from './flow-field.js';

/* Mount after load so the canvas raster never competes with hero media
   for the critical rendering path. */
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
