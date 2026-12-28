/* Tests for js/dom.js compatibility helpers. Both helpers exist for
 * browsers that predate Element.replaceChildren and
 * MediaQueryList.addEventListener, so each branch gets covered with a
 * stub element or media query object. */

import { describe, expect, it, vi } from 'vitest';
import { onMediaChange, replaceChildren } from '../js/dom.js';

/* Minimal stand in for a DOM element: assigning textContent clears the
 * child list the way the real setter does, and append records nodes. */
function fakeElement() {
  const element = {
    nodes: [],
    text: '',
    append(...added) {
      element.nodes.push(...added);
    },
  };
  Object.defineProperty(element, 'textContent', {
    get() {
      return element.text;
    },
    set(value) {
      element.text = value;
      if (value === '') {
        element.nodes = [];
      }
    },
  });
  return element;
}

describe('replaceChildren', () => {
  it('clears existing content and appends the given nodes', () => {
    const element = fakeElement();
    element.nodes.push({ node: 'old' });
    const first = { node: 1 };
    const second = { node: 2 };

    replaceChildren(element, first, second);

    expect(element.textContent).toBe('');
    expect(element.nodes).toEqual([first, second]);
  });

  it('leaves the element empty when called with no nodes', () => {
    const element = fakeElement();
    element.nodes.push({ node: 'old' });

    replaceChildren(element);

    expect(element.textContent).toBe('');
    expect(element.nodes).toEqual([]);
  });
});

describe('onMediaChange', () => {
  it('uses addEventListener and returns a matching unsubscribe', () => {
    const query = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    };
    const handler = vi.fn();

    const unsubscribe = onMediaChange(query, handler);

    expect(query.addEventListener).toHaveBeenCalledWith('change', handler);
    expect(query.addListener).not.toHaveBeenCalled();

    unsubscribe();

    expect(query.removeEventListener).toHaveBeenCalledWith('change', handler);
    expect(query.removeListener).not.toHaveBeenCalled();
  });

  it('falls back to addListener when addEventListener is absent', () => {
    const query = {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    };
    const handler = vi.fn();

    const unsubscribe = onMediaChange(query, handler);

    expect(query.addListener).toHaveBeenCalledWith(handler);

    unsubscribe();

    expect(query.removeListener).toHaveBeenCalledWith(handler);
  });
});
