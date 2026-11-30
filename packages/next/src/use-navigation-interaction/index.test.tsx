/*
 * Tests the mode Next entry points select when `mode` is omitted, through each
 * public entry point.
 */

import { fireEvent, render } from '@testing-library/react';

import { FastLink } from '../fast-link';
import { FastLinkRegion } from '../fast-link-region';
import { HookLink, pointerDown, router } from '../testing';

it.each(['link', 'region', 'hook'] as const)(
  'navigates on press through %s when mode is omitted',
  (binding) => {
    const { getByRole } = render(
      binding === 'link' ? (
        <FastLink href="/guide">Guide</FastLink>
      ) : binding === 'hook' ? (
        <HookLink href="/guide" />
      ) : (
        <FastLinkRegion basePath="/docs">
          <a href="/docs/guide">Guide</a>
        </FastLinkRegion>
      ),
    );
    const anchor = getByRole('link');

    pointerDown(anchor);
    expect(router.push).toHaveBeenCalledExactlyOnceWith('/guide', {
      scroll: undefined,
      transitionTypes: undefined,
    });
    expect(fireEvent.click(anchor, { detail: 1 })).toBe(false);

    expect(router.push).toHaveBeenCalledTimes(1);
  },
);
