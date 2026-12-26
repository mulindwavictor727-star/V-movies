/* Shared navigation behavior. */

import { mountFlowField } from './flow-field.js';

const main = document.getElementById('main-content');
if (main) {
  mountFlowField(main);
}
