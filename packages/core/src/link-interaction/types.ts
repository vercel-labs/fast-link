import type { FastLinkIntent } from '../interaction';
import type { PreparedClick } from './click-gesture';

/** How a link interaction controller handles eligible primary mouse input. */
export type LinkMode = 'release' | 'immediate' | 'native';

/** Options for `createLinkInteraction`, copied at creation and on each `update()`. */
export type LinkInteractionOptions<P> =
  | ReleaseLinkOptions<P>
  | ImmediateLinkOptions
  | NativeLinkOptions;

/** Prepares after an eligible press; the caller matches the click with `matchClick` and navigates. */
export interface ReleaseLinkOptions<P> {
  mode: 'release';
  /**
   * Starts work for the destination, without navigating, in the task after an
   * eligible press. Skipped if the press is already matched, discarded, inactive,
   * or no longer owned. The result becomes `prepared` from `consume()`.
   * Errors are ignored; the click can still navigate.
   */
  prepare(intent: FastLinkIntent): P | null;
}

/** Navigates on eligible press, before release, and suppresses the follow-up click. */
export interface ImmediateLinkOptions {
  mode: 'immediate';
  /**
   * Return `false` to cancel navigation. Errors propagate. The follow-up click
   * stays suppressed in every case.
   */
  beforeNavigate?(intent: FastLinkIntent): boolean;
  /** Navigates with the intent rechecked after `beforeNavigate`. Errors propagate. */
  navigate(intent: FastLinkIntent): void;
}

/** Leaves new interactions to ordinary link behavior; root ownership and earlier suppression remain. */
export interface NativeLinkOptions {
  mode: 'native';
}

/** Controls one root's selected mode, its listeners, and follow-up click suppression. */
export interface LinkInteractionController<P> {
  /**
   * Replaces every option with a copy. Never clears follow-up click suppression.
   *
   * - Same mode: keeps pending work. A pending release preparation calls the new `prepare`.
   * - Mode change: discards release preparation and cancels a running `beforeNavigate`.
   */
  update(options: LinkInteractionOptions<P>): void;
  /**
   * Release mode: returns the click matched to the pending press, or `null`.
   * Run your guards, then call `consume()` or `discard()` on the result.
   */
  matchClick(event: MouseEvent): PreparedClick<P> | null;
  /**
   * Prevents the follow-up click of an accepted immediate press, including one
   * owned by a managed descendant or a separately bundled copy. Propagation is
   * preserved. Returns whether the click is suppressed so a framework can also
   * prevent its own event wrapper.
   */
  suppressClick(event: MouseEvent): boolean;
  /**
   * Drops release-mode preparation and matched candidates only. Never clears
   * follow-up click suppression.
   */
  discard(): void;
  /** Destroys pending work, suppression, listeners, and root ownership. Repeated calls do nothing. */
  destroy(): void;
}
