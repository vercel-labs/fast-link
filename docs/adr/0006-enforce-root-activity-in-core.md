# Enforce root activity in core

Core enforces whether a root is active, and adapters only report it.

- A framework ref can detach a root and reattach it within one commit, so the
  adapter keeps the controller alive while the root is detached.
- Until the controller is destroyed it still receives input.
- A guard or caller ref cleanup can dispatch a press while the root is
  detached.

## Decision

A press on a detached root stays native. Core claims, prepares, arms click
suppression, and lets navigation proceed only while the root is active.

`createLinkInteraction` accepts an optional `isActive` callback. Core checks
it:

- Before claiming a press, preparing, or arming follow-up click suppression.
- Again before an immediate press navigates or a release click is matched or
  consumed.

The React root binding passes its `isAttached` check.

## Consequences

- Any framework adapter gets correct ordering by reporting attachment.
- `isActive` is an optional third parameter that defaults to always active. It
  sits outside `options` because `update()` replaces options, while the adapter
  reports attachment for the controller's lifetime.
- The detached root keeps its region ownership, so containing regions leave
  the link native too; see [link ownership](./0005-coordinate-link-ownership.md).
- Suppression armed before detachment still applies and settles as usual.
- A guard that detaches the root cancels immediate navigation, and its
  follow-up click stays suppressed, as with a guard that returns `false`.

## Alternative considered

An adapter wrapper that rejects core's callbacks while detached cannot order
this correctly:

- Immediate mode arms follow-up click suppression before it calls
  `beforeNavigate`, so a wrapper that rejects activation from that callback
  acts too late. Every immediate press on a detached root suppresses its own
  follow-up click, and nothing navigates.
- The wrapper would also make each adapter depend on the selected
  [mode](./0002-navigation-modes.md).
- Core already owns eligibility, event ordering, and suppression.

## Implementation and tests

- Implementation: [link interaction](../../packages/core/src/link-interaction/index.ts),
  its [gesture engine](../../packages/core/src/link-interaction/click-gesture.ts),
  and the [React root binding](../../packages/react/src/root-binding/index.ts).
- The root activity cases in the
  [link interaction tests](../../packages/core/src/link-interaction/index.test.ts)
  cover detached presses, guards, release clicks, and earlier suppression.
- The core [README](../../packages/core/README.md#createlinkinteraction)
  documents the caller contract.
