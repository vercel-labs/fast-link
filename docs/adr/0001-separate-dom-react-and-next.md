# Separate DOM behavior, React lifecycle, and Next routing

Fast Link publishes three packages so adapters share interaction behavior
without requiring every caller to use React or Next.js.

## Packages

- `@fast-link/core` owns link eligibility, capture listeners, event
  deduplication, follow-up click suppression, and controller cleanup. It also
  runs navigation decisions without importing a framework.
- `@fast-link/react` binds a core controller to a React-owned element through a
  callback ref.
  - It returns stable handlers the caller wires into its click handling:
    `suppressClick` in click capture, `matchClick` and `discard` for release
    clicks.
  - It composes a caller ref, applies committed options, reports attachment,
    and cleans up when the root changes or unmounts.
  - It renders no wrapper and imports no router.
- `@fast-link/next` constructs App Router destinations and provides `FastLink`,
  `FastLinkRegion`, and `useFastLink` for custom renderers. It depends on both
  packages and uses core's eligibility rules.

## Routing stays outside core

- Router destinations, history, scroll, and transitions belong to adapters.
- Applications determine router ownership.
- Core can execute a navigation decision without knowing the application's
  routes or framework.

## Why React lifecycle has its own package

- The separate React package keeps controller and ref lifecycle in one place.
- Adapters update the existing controller when options change, so a pending
  follow-up click survives rerenders.

## Alternative considered

Implementing this lifecycle in each adapter would duplicate the same cleanup
and update rules.

## Implementation

[`createLinkInteraction`](../../packages/core/src/link-interaction/index.ts),
[`useLinkInteraction`](../../packages/react/src/use-link-interaction/index.ts), and
[`useFastLink`](../../packages/next/src/use-fast-link/index.ts).
