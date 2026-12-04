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
 * @param mode Defaults to `immediate`. This is the only place Next applies that
 *   default; entry points pass their `mode` prop through unchanged.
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
 * Accepts a matched release click after the entry point's own guards. Runs
 * `onNavigate`, then consumes `candidate` and navigates with current routing.
 *
 * - Prevents `event` when navigating, or when the guard cancels or throws.
 * - Leaves `event` unprevented if `candidate` is missing or rejected, so the
 *   click stays native or Next Link navigates.
 * - The caller matches `candidate` and discards it afterward.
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
