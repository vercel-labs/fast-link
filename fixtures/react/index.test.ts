import assert from 'node:assert/strict';
import { test } from 'node:test';

import { useLinkInteraction } from '@fast-link/react';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

test('the built hook renders release and immediate roots on the server without DOM globals or ref attachment', () => {
  assert.equal(typeof window, 'undefined');
  assert.equal(typeof document, 'undefined');
  const regionRef = { current: null as HTMLDivElement | null };
  const linkRef = { current: null as HTMLAnchorElement | null };
  function Region() {
    const region = useLinkInteraction<never, HTMLDivElement>({
      mode: 'release',
      forwardedRef: regionRef,
      prepare: () => {
        throw new Error('Server rendering must not prepare');
      },
    });
    const link = useLinkInteraction<never, HTMLAnchorElement>({
      mode: 'immediate',
      forwardedRef: linkRef,
      navigate: () => {
        throw new Error('Server rendering must not navigate');
      },
    });
    return createElement(
      'div',
      { ref: region.ref },
      createElement(
        'a',
        {
          href: '/first',
          ref: link.ref,
          onClickCapture: link.suppressClick,
        },
        'First',
      ),
    );
  }
  // React 19 runs no layout effects on the server and must not warn about them.
  const logged: unknown[][] = [];
  const { error, warn } = console;
  console.error = (...args: unknown[]) => logged.push(args);
  console.warn = (...args: unknown[]) => logged.push(args);
  let html: string;
  try {
    html = renderToString(createElement(Region));
  } finally {
    console.error = error;
    console.warn = warn;
  }
  assert.equal(html, '<div><a href="/first">First</a></div>');
  assert.deepEqual(logged, []);
  assert.equal(regionRef.current, null);
  assert.equal(linkRef.current, null);
});
