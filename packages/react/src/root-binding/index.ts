import type {
  LinkInteractionController,
  LinkInteractionOptions,
  PreparedClick,
} from '@fast-link/core';
import { useLayoutEffect, useState, type ForwardedRef } from 'react';

/** The `createLinkInteraction` signature the binding calls when a root attaches. */
type CreateController<P> = (
  root: HTMLElement,
  options: LinkInteractionOptions<P>,
  isActive: () => boolean,
) => LinkInteractionController<P>;

/** One React-owned root and its link interaction controller. */
export interface RootBinding<P, T extends HTMLElement> {
  /** Stable handlers that forward to the current controller. */
  handlers: {
    ref(element: T | null): void;
    /** Returns `null` without a controller; the controller rejects detached activation. */
    matchClick(event: MouseEvent): PreparedClick<P> | null;
    discard(): void;
  };
  /** The controller, retained while a detached ref may reattach in the same commit. */
  controller(): LinkInteractionController<P> | null;
}

/**
 * Binds one link interaction controller to the element receiving `handlers.ref`.
 *
 * - Creates the controller when the ref attaches, including when React replays
 *   refs for Strict Mode or a revealed `<Activity>`.
 * - Publishes committed options after every commit, before replacing a changed
 *   caller ref.
 * - Reattaching the same element keeps the controller and its pending work.
 * - Replacing the element, staying detached after the commit, or unmounting
 *   destroys it.
 * - Passes `isAttached` to the factory, whose controller rejects input and
 *   activation while the ref is detached.
 *
 * The binding renders nothing. React 19 runs no layout effects during server
 * rendering and does not warn about them.
 */
export function useRootBinding<P, T extends HTMLElement>(
  createController: CreateController<P>,
  options: LinkInteractionOptions<P>,
  forwardedRef: ForwardedRef<T>,
): RootBinding<P, T> {
  const [binding] = useState(() =>
    createRootBinding<P, T>(createController, options, forwardedRef),
  );
  useLayoutEffect(binding.mount, [binding]);
  useLayoutEffect(() => {
    binding.update(options, forwardedRef);
  });
  return binding;
}

function createRootBinding<P, T extends HTMLElement>(
  createController: CreateController<P>,
  initialOptions: LinkInteractionOptions<P>,
  initialRef: ForwardedRef<T>,
) {
  let options = initialOptions;
  let forwardedRef = initialRef;
  let element: T | null = null;
  // The element that owns the controller, kept across a transient detach.
  let root: T | null = null;
  let controller: LinkInteractionController<P> | null = null;
  let refCleanup: (() => void) | undefined;
  const isAttached = () => element !== null;
  const discard = () => controller?.discard();

  function destroyController(): void {
    controller?.destroy();
    controller = root = null;
  }

  // Runs the previous caller ref's cleanup, then assigns the current element.
  function replaceRef(): void {
    refCleanup?.();
    refCleanup = element ? attachRef(forwardedRef, element) : undefined;
  }

  function ref(nextElement: T | null): void {
    if (element === nextElement) return;
    const isReplacement = nextElement !== null && root !== nextElement;
    if (isReplacement) destroyController();
    // Record the detachment first: caller ref cleanup can dispatch input.
    element = nextElement;
    replaceRef();

    if (element) {
      if (controller) return;
      root = element;
      controller = createController(element, options, isAttached);
      return;
    }
    // Renderers such as Next Link can reattach the same element within one
    // commit. Keep pending work until then; activation is rejected meanwhile.
    queueMicrotask(() => {
      if (!element) destroyController();
    });
  }

  return {
    handlers: {
      ref,
      matchClick: (event: MouseEvent) => controller?.matchClick(event) ?? null,
      discard,
    },
    controller: () => controller,
    update(
      nextOptions: LinkInteractionOptions<P>,
      nextRef: ForwardedRef<T>,
    ): void {
      const isRefChanged = forwardedRef !== nextRef;
      options = nextOptions;
      forwardedRef = nextRef;
      // Caller refs can dispatch input. Publish options before replacing them.
      controller?.update(options);
      if (isRefChanged) replaceRef();
    },
    // Unmount destroys synchronously. Hidden `<Activity>` and Strict Mode replay
    // also detach the ref, which re-creates the controller when it reattaches.
    mount: () => destroyController,
  };
}

function attachRef<T>(
  ref: ForwardedRef<T>,
  element: T,
): (() => void) | undefined {
  if (typeof ref === 'function') {
    const cleanup = ref(element);
    return typeof cleanup === 'function' ? cleanup : () => ref(null);
  }
  if (!ref) return;
  ref.current = element;
  return () => {
    ref.current = null;
  };
}
