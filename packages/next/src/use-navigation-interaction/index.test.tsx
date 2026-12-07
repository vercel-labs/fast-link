/*
 * Tests the mode Next entry points select when `mode` is omitted, through each
 * public entry point.
 */

import { fireEvent, render } from '@testing-library/react';
import type { JSX } from 'react';

import { FastLink } from '../fast-link';
import { FastLinkRegion } from '../fast-link-region';
import { HookLink, pointerDown, router } from '../testing';

const bindings: [name: string, render: () => JSX.Element][] = [
  ['link', () => <FastLink href="/guide">Guide</FastLink>],
  ['hook', () => <HookLink href="/guide" />],
  [
    'region',
    () => (
      <FastLinkRegion basePath="/docs">
        <a href="/docs/guide">Guide</a>
      </FastLinkRegion>
    ),
  ],
  // A managed link applies the default instead of its region's mode.
  [
    'link inside a release region',
    () => (
      <FastLinkRegion mode="release">
        <FastLink href="/guide">Guide</FastLink>
      </FastLinkRegion>
    ),
  ],
  [
    'link inside a native region',
    () => (
      <FastLinkRegion mode="native">
        <FastLink href="/guide">Guide</FastLink>
      </FastLinkRegion>
    ),
  ],
];

it.each(bindings)(
  'navigates on press through %s when mode is omitted',
  (_name, renderBinding) => {
    const { getByRole } = render(renderBinding());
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
