/*
 * Tests navigation policy integration across Next links, regions, and custom
 * renderers. Checks router proposals, document navigation, and failure fallback
 * while keeping each adapter's destination and history choices intact.
 */

import { fireEvent, render } from '@testing-library/react';

import { FastLink } from '../fast-link';
import { FastLinkRegion } from '../fast-link-region';
import {
  HookLink,
  pointerDown,
  router,
  captureErrors,
  stubLocation,
} from '../testing';
import type { FastNavigationPolicy } from './index';

describe('navigation policy', () => {
  it('lets a managed Link own its proposal inside a Region and override only scroll', () => {
    const regionPolicy = vi.fn();
    const order: string[] = [];
    const policy: FastNavigationPolicy = (intent, proposed) => {
      order.push('policy');
      expect(intent.href).toBe('/docs/pricing');
      expect(proposed).toEqual({
        destination: '/pricing',
        method: 'replace',
        scroll: true,
      });
      Reflect.set(proposed, 'destination', '/changed');
      Reflect.set(proposed, 'method', 'push');
      return {
        kind: 'router',
        scroll: false,
        destination: '/ignored',
        method: 'push',
      };
    };
    const { getByRole } = render(
      <FastLinkRegion mode="release" navigationPolicy={regionPolicy}>
        <FastLink
          mode="release"
          href="/pricing"
          replace
          scroll
          transitionTypes={['slide']}
          navigationPolicy={policy}
          onNavigate={() => order.push('navigate')}
          onFastNavigate={(_, decision) =>
            order.push(`observe:${decision.kind}`)
          }
        >
          Pricing
        </FastLink>
      </FastLinkRegion>,
    );
    pointerDown(getByRole('link'));
    expect(order).toEqual([]);
    fireEvent.click(getByRole('link'), { detail: 1 });
    expect(order).toEqual(['navigate', 'policy', 'observe:router']);
    expect(regionPolicy).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledExactlyOnceWith('/pricing', {
      scroll: false,
      transitionTypes: ['slide'],
    });
    expect(router.push).not.toHaveBeenCalled();
  });
});

it.each([{ mode: 'native' as const }, { 'data-no-fast-link': '' }])(
  'keeps a native managed Link inside a Region native: %o',
  (options) => {
    const policy = vi.fn();
    const observe = vi.fn();
    router.experimental_prepare = vi.fn(() => ({
      push: vi.fn(),
      replace: vi.fn(),
    }));
    const { getByRole } = render(
      <FastLinkRegion
        mode="release"
        navigationPolicy={policy}
        onFastNavigate={observe}
      >
        <FastLink
          mode="release"
          href="/pricing"
          {...options}
          onFastNavigate={observe}
        >
          Pricing
        </FastLink>
      </FastLinkRegion>,
    );
    pointerDown(getByRole('link'));
    fireEvent.click(getByRole('link'), { detail: 1 });
    expect(router.experimental_prepare).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expect(observe).not.toHaveBeenCalled();
    expect(policy).not.toHaveBeenCalled();
  },
);

it.each([undefined, false, true])(
  'applies Region scroll only when supplied: %s',
  (scroll) => {
    const policy: FastNavigationPolicy = (intent, proposed) => {
      expect(intent.url.href).toBe(
        'https://example.com/docs/docs/guide?q=yes#read',
      );
      expect(proposed).toEqual({
        destination: '/docs/guide?q=yes#read',
        method: 'push',
        scroll: undefined,
      });
      Reflect.set(proposed, 'destination', '/changed');
      return { kind: 'router', scroll };
    };
    const { getByRole } = render(
      <FastLinkRegion mode="release" basePath="/docs" navigationPolicy={policy}>
        <a href="/docs/docs/guide?q=yes#read">Guide</a>
      </FastLinkRegion>,
    );
    pointerDown(getByRole('link'));
    fireEvent.click(getByRole('link'), { detail: 1 });
    expect(router.push.mock.calls).toEqual([
      ['/docs/guide?q=yes#read', { scroll, transitionTypes: undefined }],
    ]);
  },
);

it.each([undefined, false, true])(
  'retains Link history and transitions with policy scroll=%s',
  (scroll) => {
    const { getByRole } = render(
      <FastLink
        mode="release"
        href={{ pathname: '/guide', query: { ref: 'a b' }, hash: 'read' }}
        replace
        scroll={false}
        transitionTypes={['slide']}
        navigationPolicy={() => ({ kind: 'router', scroll })}
      >
        Guide
      </FastLink>,
    );
    pointerDown(getByRole('link'));
    fireEvent.click(getByRole('link'), { detail: 1 });
    expect(router.replace).toHaveBeenCalledExactlyOnceWith(
      '/guide?ref=a+b#read',
      { scroll: scroll ?? false, transitionTypes: ['slide'] },
    );
  },
);

it.each(
  (['link', 'region', 'hook'] as const).flatMap((binding) =>
    (['release', 'immediate'] as const).map((mode) => [binding, mode] as const),
  ),
)(
  'runs document policy and failure fallback through %s in %s mode',
  (binding, mode) => {
    const assign = vi.fn();
    const replace = vi.fn();
    const observe = vi.fn();
    const failure = new Error('policy failed');
    // Document decisions never prepare, so release classifies at press and click.
    router.experimental_prepare = vi.fn();
    const classifications = mode === 'release' ? 2 : 1;
    let fail = false;
    let calls = 0;
    const policy: FastNavigationPolicy = (intent) => {
      calls++;
      intent.url.pathname = '/changed';
      if (fail) throw failure;
      return { kind: 'document', method: 'replace' };
    };
    const options = { mode, navigationPolicy: policy, onFastNavigate: observe };
    const { getByRole } = render(
      binding === 'link' ? (
        <FastLink href="/guide" {...options}>
          Guide
        </FastLink>
      ) : binding === 'hook' ? (
        <HookLink href="/guide" {...options} />
      ) : (
        <FastLinkRegion basePath="/docs" {...options}>
          <a href="/docs/guide">Guide</a>
        </FastLinkRegion>
      ),
    );
    const anchor = getByRole('link');
    stubLocation(anchor, { assign, replace });
    pointerDown(anchor);
    fireEvent.click(anchor, { detail: 1 });
    expect(replace).toHaveBeenCalledExactlyOnceWith(
      'https://example.com/docs/guide',
    );
    expect(observe).toHaveBeenCalledWith(expect.anything(), {
      kind: 'document',
      method: 'replace',
    });
    expect(calls).toBe(classifications);
    fail = true;
    expect(
      captureErrors(() => {
        pointerDown(anchor);
        fireEvent.click(anchor, { detail: 1 });
      }),
    ).toEqual([failure]);
    expect(assign).toHaveBeenCalledExactlyOnceWith(
      'https://example.com/docs/guide',
    );
    expect(observe).toHaveBeenCalledTimes(1);
    expect(calls).toBe(2 * classifications);
    expect(router.experimental_prepare).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  },
);
