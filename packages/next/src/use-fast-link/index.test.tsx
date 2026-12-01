import { fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { flushSync } from 'react-dom';

import {
  HookLink,
  captureErrors,
  pointerDown,
  router,
  trackListeners,
} from '../testing';
import { useFastLink } from './index';

it('prepares right after press and commits at click capture after the caller guard', () => {
  const events: string[] = [];
  const push = vi.fn(() => events.push('commit'));
  router.experimental_prepare = vi.fn(() => ({ push, replace: vi.fn() }));
  const { getByRole } = render(
    <HookLink
      mode="release"
      href="/guide"
      onClickCapture={() => events.push('guard')}
    />,
  );
  const anchor = getByRole('link');
  pointerDown(anchor);
  expect(router.experimental_prepare).toHaveBeenCalledExactlyOnceWith('/guide');
  expect(router.push).not.toHaveBeenCalled();
  expect(events).toEqual([]);
  fireEvent.click(anchor, { detail: 1 });
  expect(events).toEqual(['guard', 'commit']);
  expect(router.push).not.toHaveBeenCalled();
});

it.each(['onClickCapture', 'onNavigate'] as const)(
  'allows %s to cancel before policy and navigation',
  (guard) => {
    const push = vi.fn();
    router.experimental_prepare = vi.fn(() => ({ push, replace: vi.fn() }));
    const policy = vi.fn(() => ({ kind: 'router' as const }));
    const { getByRole } = render(
      <HookLink
        mode="release"
        href="/guide"
        navigationPolicy={policy}
        {...{
          [guard]: (event: { preventDefault(): void }) =>
            event.preventDefault(),
        }}
      />,
    );
    const anchor = getByRole('link');
    let isPreventedAtCapture: boolean | null = null;
    // Runs after React's capture handlers and before the Link mock's onClick,
    // which would otherwise prevent the click itself.
    const observe = (event: Event) => {
      isPreventedAtCapture = event.defaultPrevented;
    };
    anchor.addEventListener('click', observe);
    const listeners = trackListeners();
    try {
      pointerDown(anchor);
      fireEvent.click(anchor, { detail: 1 });
      // The canceled click discards preparation and its cancellation listeners.
      expect(listeners.live()).toEqual([]);
    } finally {
      listeners.restore();
      anchor.removeEventListener('click', observe);
    }
    // Like Next Link, a canceled guard leaves the click prevented.
    expect(isPreventedAtCapture).toBe(true);
    expect(policy).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  },
);

it('reads policy and commit options after a capture guard synchronously commits new props', () => {
  const replace = vi.fn();
  router.experimental_prepare = vi.fn(() => ({ push: vi.fn(), replace }));
  const nextPolicy = vi.fn(() => ({ kind: 'router' as const, scroll: false }));
  function Renderer() {
    const [changed, setChanged] = useState(false);
    const binding = useFastLink({
      mode: 'release',
      href: '/guide',
      replace: changed,
      navigationPolicy: changed ? nextPolicy : () => ({ kind: 'router' }),
      onClickCapture: () => flushSync(() => setChanged(true)),
    });
    return (
      <a href="/guide" {...binding}>
        Guide
      </a>
    );
  }
  const { getByRole } = render(<Renderer />);
  const anchor = getByRole('link');
  pointerDown(anchor);
  fireEvent.click(anchor, { detail: 1 });
  expect(nextPolicy).toHaveBeenCalledTimes(1);
  expect(replace).toHaveBeenCalledExactlyOnceWith({
    scroll: false,
    transitionTypes: undefined,
  });
  expect(router.replace).not.toHaveBeenCalled();
});

it('publishes the capture guard before a replacement ref dispatches a click', () => {
  const observed: string[] = [];
  const firstRef = vi.fn();
  const secondRef = (anchor: HTMLAnchorElement | null) => {
    anchor?.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }),
    );
  };
  const { getByRole, rerender } = render(
    <HookLink
      mode="release"
      href="/guide"
      forwardedRef={firstRef}
      onClickCapture={() => observed.push('first')}
    />,
  );
  pointerDown(getByRole('link'));
  rerender(
    <HookLink
      mode="release"
      href="/guide"
      forwardedRef={secondRef}
      onClickCapture={() => observed.push('second')}
    />,
  );
  expect(observed).toEqual(['second']);
  expect(router.push).toHaveBeenCalledTimes(1);
});

it('runs onNavigate and navigates on press in immediate mode, then passes the prevented click to onClickCapture', () => {
  const events: string[] = [];
  router.experimental_prepare = vi.fn();
  const { getByRole } = render(
    <HookLink
      href="/guide"
      mode="immediate"
      onNavigate={() => events.push('navigate')}
      onFastNavigate={() => events.push('fast')}
      onClickCapture={(event) =>
        events.push(event.defaultPrevented ? 'prevented' : 'allowed')
      }
    />,
  );
  const anchor = getByRole('link');

  pointerDown(anchor);
  expect(events).toEqual(['navigate', 'fast']);
  expect(router.push).toHaveBeenCalledExactlyOnceWith('/guide', {
    scroll: undefined,
    transitionTypes: undefined,
  });
  expect(fireEvent.click(anchor, { detail: 1 })).toBe(false);

  expect(events).toEqual(['navigate', 'fast', 'prevented']);
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.experimental_prepare).not.toHaveBeenCalled();
});

it('leaves navigation to the renderer in native mode', () => {
  const policy = vi.fn();
  router.experimental_prepare = vi.fn();
  const { getByRole } = render(
    <HookLink href="/guide" mode="native" navigationPolicy={policy} />,
  );
  const anchor = getByRole('link');

  pointerDown(anchor);
  fireEvent.click(anchor, { detail: 1 });

  expect(router.experimental_prepare).not.toHaveBeenCalled();
  expect(policy).not.toHaveBeenCalled();
  expect(router.push).not.toHaveBeenCalled();
});

it('prevents the click without navigating when the supplied onNavigate throws', () => {
  const failure = new Error('onNavigate failed');
  const policy = vi.fn();
  // A plain anchor renderer has no Link click handler to prevent the click.
  function Renderer() {
    const binding = useFastLink({
      mode: 'release',
      href: '/guide',
      navigationPolicy: policy,
      onNavigate: () => {
        throw failure;
      },
    });
    return (
      <a href="/guide" {...binding}>
        Guide
      </a>
    );
  }
  const { getByRole } = render(<Renderer />);
  const anchor = getByRole('link');
  pointerDown(anchor);
  let allowed = true;

  expect(
    captureErrors(() => {
      allowed = fireEvent.click(anchor, { detail: 1 });
    }),
  ).toEqual([failure]);
  expect(allowed).toBe(false);
  expect(policy).not.toHaveBeenCalled();
  expect(router.push).not.toHaveBeenCalled();
});

it('leaves the click native when the link becomes ineligible during onNavigate', () => {
  const policy = vi.fn();
  // A plain anchor renderer has no Link click handler to prevent the click.
  function Renderer() {
    const binding = useFastLink({
      mode: 'release',
      href: '/guide',
      navigationPolicy: policy,
      onNavigate: () => anchor.setAttribute('download', ''),
    });
    return (
      <a href="/guide" {...binding}>
        Guide
      </a>
    );
  }
  const { getByRole } = render(<Renderer />);
  const anchor = getByRole('link');
  pointerDown(anchor);
  let isPrevented: boolean | null = null;
  // Record the outcome, then stop jsdom from attempting the download.
  const observe = (event: Event) => {
    isPrevented = event.defaultPrevented;
    event.preventDefault();
  };
  document.addEventListener('click', observe, { once: true });

  fireEvent.click(anchor, { detail: 1 });
  // The rejected candidate leaves the click to the browser.
  expect(isPrevented).toBe(false);
  expect(policy).not.toHaveBeenCalled();
  expect(router.push).not.toHaveBeenCalled();
});
