import type {
  FastLinkIntent,
  FastNavigationDecision,
  LinkMode,
} from '@fast-link/core';

/**
 * Describes the Next route before policy. Mutations do not change its destination
 * or history method.
 */
export type FastRouterProposal = Readonly<{
  destination: string;
  method: 'push' | 'replace';
  scroll?: boolean;
}>;

/**
 * Chooses App Router or document navigation. Must be synchronous and free of
 * side effects; put side effects in `onFastNavigate` or `onNavigate`.
 *
 * - Release mode: called right after press when Next supports router
 *   preparation, and again before navigating unless the click is canceled.
 * - Immediate mode: called once on press, after `onNavigate`.
 * - Read current routing data on each call.
 * - Return document navigation unless the app's router is known to own the destination.
 * - Router decisions can override only the proposed scroll behavior.
 */
export type FastNavigationPolicy = (
  intent: FastLinkIntent,
  proposed: FastRouterProposal,
) => FastNavigationDecision;

/** Navigation controls shared by `FastLink`, `FastLinkRegion`, and `useFastLink`. */
export type NavigationOptions = {
  /**
   * `immediate` (default) navigates on press. `release` prepares right after
   * press and navigates on an accepted click. `native` leaves navigation to the
   * link or renderer.
   */
  mode?: LinkMode;
  /** Chooses router or document navigation. May run on press and click; must have no side effects. */
  navigationPolicy?: FastNavigationPolicy;
  /** Observes the decision before navigation. Navigation still runs if it throws. */
  onFastNavigate?: (
    intent: FastLinkIntent,
    decision: FastNavigationDecision,
  ) => void;
};
