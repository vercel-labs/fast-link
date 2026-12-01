'use client';

import type {
  LinkInteractionOptions,
  LinkMode,
  PreparedClick,
} from '@fast-link/core';
import {
  useLinkInteraction,
  type LinkInteractionBinding,
} from '@fast-link/react';
import {
  useLayoutEffect,
  useRef,
  type ForwardedRef,
  type RefObject,
} from 'react';

import {
  navigate,
  prepareNavigation,
  type PreparedNavigation,
  type Routing,
} from '../navigation';

/** A Next Link `onNavigate` guard. Calling `preventDefault()` cancels navigation. */
export type NavigationGuard = (event: { preventDefault(): void }) => void;

/** Inputs read when an interaction runs, after any guard has committed new props. */
export type CommittedNavigation = {
  routing: Routing;
  /** Runs on press in immediate mode; capture acceptance also runs it in release mode. */
  onNavigate?: NavigationGuard;
};

/**
 * Binds one link interaction controller in the selected mode. Callbacks read
 * the committed inputs, which are published before the binding updates the
 * controller or replaces a caller ref.
 *
 * @param mode Entry points pass their optional `mode` prop through unchanged;
 * this default is the only place Next selects a mode for an omitted prop.
 */
export function useNavigationInteraction<
  C extends CommittedNavigation,
  T extends HTMLElement,
>(
  mode: LinkMode = 'immediate',
  current: C,
  forwardedRef?: ForwardedRef<T>,
): {
  binding: LinkInteractionBinding<PreparedNavigation, T>;
  committed: RefObject<C>;
} {
  const committed = useRef(current);
  // Declared before the binding so its layout effects observe current inputs.
  useLayoutEffect(() => {
    committed.current = current;
  });
  const binding = useLinkInteraction<PreparedNavigation, T>({
    ...selectInteraction(mode, committed),
    forwardedRef,
  });
  return { binding, committed };
}

/** Runs a guard and reports whether navigation may continue. */
export function runNavigationGuard(
  guard: NavigationGuard | undefined,
): boolean {
  let isCanceled = false;
  guard?.({
    preventDefault() {
      isCanceled = true;
    },
  });
  return !isCanceled;
}

/**
 * Accepts a release click after the entry point's own guards: runs
 * `onNavigate`, consumes the candidate, then prevents `event` and navigates
 * with routing read after the guard. A canceled or throwing guard also prevents
 * `event`. A missing or rejected candidate leaves `event` unprevented, so the
 * click stays native or Next Link navigates. The caller matches the candidate
 * and discards it afterward.
 */
export function acceptReleaseClick(
  committed: RefObject<CommittedNavigation>,
  candidate: PreparedClick<PreparedNavigation> | null,
  event: { preventDefault(): void },
): void {
  let shouldNavigate = false;
  try {
    shouldNavigate = runNavigationGuard(committed.current.onNavigate);
  } finally {
    if (!shouldNavigate) event.preventDefault();
  }
  // The short-circuit keeps a canceled click from consuming its candidate.
  const activation = shouldNavigate && candidate?.consume();
  if (!activation) return;
  event.preventDefault();
  navigate(committed.current.routing, activation.intent, activation.prepared);
}

// Constructs only the selected mode's callbacks.
function selectInteraction(
  mode: LinkMode,
  committed: RefObject<CommittedNavigation>,
): LinkInteractionOptions<PreparedNavigation> {
  if (mode === 'native') return { mode };
  if (mode === 'immediate') {
    return {
      mode,
      beforeNavigate: () => runNavigationGuard(committed.current.onNavigate),
      navigate: (intent) => navigate(committed.current.routing, intent),
    };
  }
  return {
    mode,
    prepare: (intent) => prepareNavigation(committed.current.routing, intent),
  };
}
