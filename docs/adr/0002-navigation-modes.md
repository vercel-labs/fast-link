# Choose a navigation mode per root

Starting link navigation before `click` costs release-time cancellation, and
applications choose that tradeoff per link or region. One controller per root
selects a mode: `immediate`, `release`, or `native`. Which root owns a link is
decided by [link ownership](./0005-coordinate-link-ownership.md), and whether a
root is active by [root activity](./0006-enforce-root-activity-in-core.md).

Every mode keeps the same input rules. Core accepts only a plain primary mouse
`pointerdown` on an eligible same-origin link. Keyboard activation, modified
clicks, and links that need native handling (see
[accepted interactions](../../packages/core/README.md#know-which-interactions-fast-link-accepts))
stay on their normal path, and core applies these rules for every adapter.
Touch and pen stay native: at `pointerdown` the contact may still become a tap,
scroll, swipe, drag, zoom, or long press, a later `pointercancel` cannot undo
navigation that has started, and waiting for `pointerup` would give up the
early start.

| Mode        | Navigates                                                | Gives up                                                                        | Gains                                             |
| ----------- | -------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------- |
| `immediate` | On press                                                 | Release-time cancellation and click-time guards; `beforeNavigate` runs on press | The whole press, on every route                   |
| `release`   | On an accepted click                                     | Gain on prefetched or cached routes                                             | Route work that finishes while the button is held |
| `native`    | Through ordinary link behavior, without forcing a reload | All acceleration                                                                | None; the root still owns its links               |

## Immediate mode

Core navigates on the eligible press. Releasing away cannot cancel, and Fast
Link has no abort or undo, so immediate mode fails WCAG 2.5.2 Pointer
Cancellation. Sites that need WCAG Level A or AA conformance use `release` or
`native`; see the [accessibility limitation](../../README.md#known-limitations).

- Core arms suppression of the follow-up click before it calls
  `beforeNavigate`. The click stays default-prevented when the guard cancels
  or throws. Suppression prevents the default action and lets the click
  propagate, so click handlers still run if their elements remain mounted, but
  they cannot cancel navigation that has started. Keyboard clicks are not
  suppressed.
- Navigation runs only if the press is still current after `beforeNavigate`:
  a new press at the root, a mode change, destruction, deactivation, or lost
  ownership cancels it. Core then rechecks the live link.
- A press can navigate even if the user drags away without producing a click.
  Links that depend on release or URL dragging use `data-no-fast-link`.
- Chrome doesn't report these navigations as soft navigations, because they
  start before the click where Chrome begins tracking one.

## Release mode

Core prepares on press and the adapter navigates on an accepted click. This
keeps release-time cancellation and has no follow-up click to suppress.

Core owns the gesture and treats preparation as opaque:

1. Core starts preparation in a task scheduled by the eligible press, not in
   the `pointerdown` handler, because router preparation does synchronous work
   that would delay the press event. The task prepares only if the gesture is
   still pending, its root is active, and the root still owns the link.
2. A new press, `pointercancel`, `dragstart`, `keydown`, window blur, or a
   release away from the link discards the gesture and clears the task. A
   release on the link also clears the task, because its click follows in the
   same task. A click matched before the task gets no prepared value and
   routes without preparation, for example under main-thread load.
3. `matchClick` returns a once-only candidate for the matching plain primary
   mouse click. The adapter runs its synchronous guards, then calls
   `consume()`, which rechecks root activity, ownership, and the live link.
4. The adapter prevents the click's default action and navigates. Next entry
   points also leave the click prevented when `onNavigate` cancels or throws,
   as Next Link does. On this path the adapter, not core, prevents the click
   and navigates.

A prepared result belongs to the authored `href` and resolved URL captured at
press; a changed destination still navigates at the click but drops the
prepared result. The Next adapter reuses preparation only for the same router
and destination, and current policy must still choose router navigation.
Policy callback identity, history method, scroll, and transitions do not make
prepared work stale. Preparation failures leave click-time routing available.
Each navigation is attempted once, because a failed attempt may already have
started navigating.
Discarding preparation does not abort provider work.

Where an adapter accepts decides which guards can cancel. `FastLink` accepts
in Next Link's `onNavigate`, after the caller's `onClick` and Next's checks.
`FastLinkRegion` and `useFastLink` accept during click capture, after their
supplied guards, so later child guards cannot cancel. Links that need those
guards use `FastLink` or opt out. Waiting for arbitrary renderers' callbacks
would require another adapter protocol.

Release mode navigates at the click, so it gains almost nothing on prefetched
or cached routes, and nothing without Next's `experimental_prepare`. It alone
doesn't establish WCAG conformance. Chrome soft-navigation reporting depends on
the Next version; see
[soft-navigation reporting](../../packages/next/README.md#soft-navigation-reporting-in-chrome).

## Changing modes and defaults

`update()` switches modes on the same controller, so the DOM node, its root
registration, and pending suppression stay in place without a remount.

- Leaving release mode discards preparation without navigating, and switching
  back cannot revive it. A mode change cancels a running `beforeNavigate`.
- Follow-up click suppression survives every update, including a change to
  `native`, and settles on its click, the next press at the root, or
  destruction.
- Only the selected path does work. Immediate mode allocates no preparation or
  cancellation tracking, release mode creates no suppression claim, and native
  mode constructs neither. All three modes ship in every entry point, so the
  selected mode doesn't reduce bundle size.

`createLinkInteraction` requires an explicit `mode`. The Next adapter applies
the `immediate` default in one place, `useNavigationInteraction`, and every
Next entry point passes its `mode` prop through unchanged.

## Alternatives considered

- One fixed press-time behavior. Immediate only would leave no conforming
  accelerated option; release only would give up immediate mode's larger gain.
- Separate controllers per mode. A switch would replace the controller and
  lose its root registration and pending click suppression.
- Core navigating at the click. Core cannot see adapter guards such as Next
  Link's `onNavigate`, so adapters accept the candidate.
- Preparation as an API separate from the mode. It would duplicate release
  mode's gesture, cancellation, and ownership rules.

Implementation: [`createLinkInteraction`](../../packages/core/src/link-interaction/index.ts),
its [gesture engine](../../packages/core/src/link-interaction/click-gesture.ts),
[`resolveFastLink`](../../packages/core/src/interaction/index.ts), and the Next
[navigation interaction](../../packages/next/src/use-navigation-interaction/index.ts).
The [click gesture tests](../../packages/core/src/link-interaction/click-gesture.test.ts)
cover cancellation, matching, revalidation, and cleanup. The
[browser tests](../../scripts/browser/core.pw.mjs) check trusted navigation
timing, click targeting, and propagation.
