# Use public Next Link and App Router interfaces

The Next adapter uses public `next/link` and App Router interfaces. Depending
on private Next modules would couple early navigation to implementation details
outside Next's public compatibility contract.

## `FastLink` and `useFastLink`

- `FastLink` delegates rendering, native activation, and prefetching to
  `next/link`.
- It navigates through the App Router using the original Link routing inputs.
- A canceled `onNavigate` stops navigation before the navigation-time policy or
  observation runs. In release mode, preparation can call the policy on press,
  before `onNavigate`.
- Release mode prepares through the optional public
  `router.experimental_prepare` API when it exists, and falls back to ordinary
  router calls otherwise.
- The Next `useFastLink` hook shares this routing behavior while leaving
  rendering and prefetching to its caller.

## `FastLinkRegion`

- `FastLinkRegion` delegates early navigation for ordinary anchors.
- Rendered anchors do not expose every Next Link prop, so they share the
  region's policy and push history.
- Applications supply configuration the region cannot read from anchors,
  including a configured `basePath`.
- Managed links retain their own routing inputs.
- The [Next integration guide](../../packages/next/README.md#add-fast-link-to-a-navigation-region)
  documents region setup and its limits.

## Pending state

- Public App Router calls do not update Link's `useLinkStatus().pending` state.
- Applications use route-level loading UI or track pending state through
  `onFastNavigate`.
- Using private Link internals to set that state would couple the adapter to
  Next implementation details.

## Unsupported Link inputs

- Native mode and opted-out links stay on the normal Link path.
- The adapter does not support `as` or `legacyBehavior`, which would hide the
  routing inputs it needs.
- See the [navigation rules](../../packages/next/README.md#understand-navigation-and-click-behavior).

## Implementation and tests

- Implementation: [`FastLink`](../../packages/next/src/fast-link/index.tsx),
  [`useFastLink`](../../packages/next/src/use-fast-link/index.ts), and
  [`FastLinkRegion`](../../packages/next/src/fast-link-region/index.tsx).
- The [FastLink tests](../../packages/next/src/fast-link/index.test.tsx) and
  [FastLinkRegion tests](../../packages/next/src/fast-link-region/index.test.tsx)
  check routing inputs and base-path handling.
