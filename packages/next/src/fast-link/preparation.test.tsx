import { fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { flushSync } from 'react-dom';

import {
  dispatchPointerDown,
  pointerDown,
  router,
  captureErrors,
  stubLocation,
  trackListeners,
} from '../testing';
import { FastLink } from './index';

it('prepares before click and commits once after caller guards', () => {
  const events: string[] = [];
  const push = vi.fn(() => events.push('commit'));
  const prepare = vi.fn(() => ({ push, replace: vi.fn() }));
  Object.assign(router, { experimental_prepare: prepare });
  const policy = vi.fn(() => {
    events.push('policy');
    return { kind: 'router' as const };
  });
  const { getByRole } = render(
    <FastLink
      mode="release"
      href="/guide"
      navigationPolicy={policy}
      onClick={() => events.push('click')}
      onNavigate={() => events.push('guard')}
      onFastNavigate={() => events.push('observe')}
    >
      Guide
    </FastLink>,
  );
  const anchor = getByRole('link');
  pointerDown(anchor);
  expect(prepare).toHaveBeenCalledExactlyOnceWith('/guide');
  expect(events).toEqual(['policy']);
  expect(router.push).not.toHaveBeenCalled();
  fireEvent.click(anchor, { detail: 1 });
  expect(events).toEqual([
    'policy',
    'click',
    'guard',
    'policy',
    'observe',
    'commit',
  ]);
  expect(push).toHaveBeenCalledTimes(1);
  expect(router.push).not.toHaveBeenCalled();
});

it('routes a click accepted before the preparation task without preparing', () => {
  const prepare = vi.fn(() => ({ push: vi.fn(), replace: vi.fn() }));
  router.experimental_prepare = prepare;
  const policy = vi.fn(() => ({ kind: 'router' as const }));
  const { getByRole } = render(
    <FastLink mode="release" href="/guide" navigationPolicy={policy}>
      Guide
    </FastLink>,
  );
  const anchor = getByRole('link');
  dispatchPointerDown(anchor);
  fireEvent.click(anchor, { detail: 1 });
  vi.runAllTimers();
  expect(router.push).toHaveBeenCalledExactlyOnceWith('/guide', {
    scroll: undefined,
    transitionTypes: undefined,
  });
  expect(policy).toHaveBeenCalledTimes(1);
  expect(prepare).not.toHaveBeenCalled();
});

it.each(['onClick', 'onNavigate'] as const)(
  'honors %s cancellation after one preparation-time classification',
  (guard) => {
    const push = vi.fn();
    const prepare = vi.fn(() => ({ push, replace: vi.fn() }));
    router.experimental_prepare = prepare;
    const policy = vi.fn(() => ({ kind: 'router' as const }));
    const observe = vi.fn();
    const { getByRole } = render(
      <FastLink
        mode="release"
        href="/guide"
        navigationPolicy={policy}
        onFastNavigate={observe}
        {...{
          [guard]: (event: { preventDefault(): void }) =>
            event.preventDefault(),
        }}
      >
        Guide
      </FastLink>,
    );
    const anchor = getByRole('link');
    pointerDown(anchor);
    fireEvent.click(anchor, { detail: 1 });
    expect(policy).toHaveBeenCalledTimes(1);
    expect(prepare).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expect(observe).not.toHaveBeenCalled();
  },
);

it.each(['throw', 'invalid'] as const)(
  'keeps %s policy errors speculative until accepted click',
  (mode) => {
    router.experimental_prepare = vi.fn();
    const failure = new Error('policy failed');
    const assign = vi.fn();
    const observe = vi.fn();
    const policy = vi.fn(() => {
      if (mode === 'throw') throw failure;
      return null as never;
    });
    const { getByRole } = render(
      <FastLink
        mode="release"
        href="/guide"
        navigationPolicy={policy}
        onFastNavigate={observe}
      >
        Guide
      </FastLink>,
    );
    const anchor = getByRole('link');
    stubLocation(anchor, { assign });
    expect(captureErrors(() => pointerDown(anchor))).toEqual([]);
    expect(assign).not.toHaveBeenCalled();
    const errors = captureErrors(() => fireEvent.click(anchor, { detail: 1 }));
    expect(errors).toHaveLength(1);
    expect(errors[0]).toEqual(
      mode === 'throw'
        ? failure
        : new TypeError('Invalid Fast Navigation decision'),
    );
    expect(assign).toHaveBeenCalledExactlyOnceWith(
      'https://example.com/docs/guide',
    );
    expect(router.experimental_prepare).not.toHaveBeenCalled();
    expect(observe).not.toHaveBeenCalled();
  },
);

it('keeps click routing available when the provider throws during preparation', () => {
  router.experimental_prepare = vi.fn(() => {
    throw new Error('disabled router queue');
  });
  const { getByRole } = render(
    <FastLink
      mode="release"
      href="/guide"
      replace
      scroll={false}
      transitionTypes={['slide']}
    >
      Guide
    </FastLink>,
  );
  const anchor = getByRole('link');
  expect(captureErrors(() => pointerDown(anchor))).toEqual([]);
  expect(router.replace).not.toHaveBeenCalled();
  fireEvent.click(anchor, { detail: 1 });
  expect(router.replace).toHaveBeenCalledExactlyOnceWith('/guide', {
    scroll: false,
    transitionTypes: ['slide'],
  });
});

it('discards stale preparation after href and options change', () => {
  const push = vi.fn();
  const replace = vi.fn();
  router.experimental_prepare = vi.fn(() => ({ push, replace }));
  const { getByRole, rerender } = render(
    <FastLink mode="release" href="/first">
      Guide
    </FastLink>,
  );
  const anchor = getByRole('link');
  pointerDown(anchor);
  rerender(
    <FastLink mode="release" href="/second" replace scroll={false}>
      Guide
    </FastLink>,
  );
  fireEvent.click(anchor, { detail: 1 });
  expect(push).not.toHaveBeenCalled();
  expect(replace).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledExactlyOnceWith('/second', {
    scroll: false,
    transitionTypes: undefined,
  });
});

it.each(['onClick', 'onNavigate'] as const)(
  'uses policy committed during %s instead of the prepared router handle',
  (guard) => {
    const push = vi.fn();
    router.experimental_prepare = vi.fn(() => ({ push, replace: vi.fn() }));
    const firstPolicy = vi.fn(() => ({ kind: 'router' as const }));
    const nextPolicy = vi.fn(() => ({
      kind: 'document' as const,
      method: 'assign' as const,
    }));
    const assign = vi.fn();
    function Consumer() {
      const [changed, setChanged] = useState(false);
      return (
        <FastLink
          mode="release"
          href="/guide"
          navigationPolicy={changed ? nextPolicy : firstPolicy}
          {...{ [guard]: () => flushSync(() => setChanged(true)) }}
        >
          Guide
        </FastLink>
      );
    }
    const { getByRole } = render(<Consumer />);
    const anchor = getByRole('link');
    stubLocation(anchor, { assign });
    pointerDown(anchor);
    fireEvent.click(anchor, { detail: 1 });

    expect(firstPolicy).toHaveBeenCalledTimes(1);
    expect(nextPolicy).toHaveBeenCalledTimes(1);
    expect(assign).toHaveBeenCalledExactlyOnceWith(
      'https://example.com/docs/guide',
    );
    expect(push).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  },
);

it('uses routing options and observation committed during onNavigate', () => {
  const push = vi.fn();
  const replace = vi.fn();
  const firstObserver = vi.fn();
  const nextObserver = vi.fn();
  router.experimental_prepare = vi.fn(() => ({ push, replace }));
  function Consumer() {
    const [changed, setChanged] = useState(false);
    return (
      <FastLink
        mode="release"
        href="/guide"
        navigationPolicy={() => ({ kind: 'router' })}
        replace={changed}
        scroll={!changed}
        transitionTypes={changed ? ['updated'] : ['original']}
        onFastNavigate={changed ? nextObserver : firstObserver}
        onNavigate={() => flushSync(() => setChanged(true))}
      >
        Guide
      </FastLink>
    );
  }
  const { getByRole } = render(<Consumer />);
  const anchor = getByRole('link');
  pointerDown(anchor);
  fireEvent.click(anchor, { detail: 1 });

  expect(push).not.toHaveBeenCalled();
  expect(replace).toHaveBeenCalledExactlyOnceWith({
    scroll: false,
    transitionTypes: ['updated'],
  });
  expect(router.replace).not.toHaveBeenCalled();
  expect(firstObserver).not.toHaveBeenCalled();
  expect(nextObserver).toHaveBeenCalledTimes(1);
});

it('uses an onNavigate guard committed during onClick', () => {
  const push = vi.fn();
  const guard = vi.fn((event: { preventDefault(): void }) =>
    event.preventDefault(),
  );
  router.experimental_prepare = vi.fn(() => ({ push, replace: vi.fn() }));
  function Consumer() {
    const [changed, setChanged] = useState(false);
    return (
      <FastLink
        mode="release"
        href="/guide"
        onClick={() => flushSync(() => setChanged(true))}
        onNavigate={changed ? guard : undefined}
      >
        Guide
      </FastLink>
    );
  }
  const { getByRole } = render(<Consumer />);
  const anchor = getByRole('link');
  pointerDown(anchor);
  fireEvent.click(anchor, { detail: 1 });

  expect(guard).toHaveBeenCalledTimes(1);
  expect(push).not.toHaveBeenCalled();
  expect(router.push).not.toHaveBeenCalled();
});

it('discards preparation in a microtask when Next Link never calls onNavigate', async () => {
  const { getByRole } = render(
    <FastLink
      mode="release"
      href="/guide"
      onClick={(event) => event.currentTarget.setAttribute('download', '')}
    >
      Guide
    </FastLink>,
  );
  const anchor = getByRole('link');
  const stopPreventing = preventUnhandledClicks();
  const listeners = trackListeners();
  try {
    pointerDown(anchor);
    fireEvent.click(anchor, { detail: 1 });
    expect(listeners.live()).not.toEqual([]);
    await Promise.resolve();
    expect(listeners.live()).toEqual([]);
    expect(router.push).not.toHaveBeenCalled();
  } finally {
    listeners.restore();
    stopPreventing();
  }
});

it('discards preparation when the caller onClick throws', () => {
  const failure = new Error('onClick failed');
  const { getByRole } = render(
    <FastLink
      mode="release"
      href="/guide"
      onClick={() => {
        throw failure;
      }}
    >
      Guide
    </FastLink>,
  );
  const anchor = getByRole('link');
  const stopPreventing = preventUnhandledClicks();
  const listeners = trackListeners();
  try {
    pointerDown(anchor);
    expect(captureErrors(() => fireEvent.click(anchor, { detail: 1 }))).toEqual(
      [failure],
    );
    expect(listeners.live()).toEqual([]);
    expect(router.push).not.toHaveBeenCalled();
  } finally {
    listeners.restore();
    stopPreventing();
  }
});

// Keeps jsdom from attempting the document navigation of a click left native.
function preventUnhandledClicks(): () => void {
  document.addEventListener('click', preventDefault);
  return () => document.removeEventListener('click', preventDefault);
}

function preventDefault(event: Event): void {
  event.preventDefault();
}
