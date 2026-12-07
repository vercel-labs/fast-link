---
name: fast-link
description: Fast Link provides early mouse link navigation. Integrate, migrate, troubleshoot, or review it when Fast Link is named, when the project uses or is adopting @fast-link/next, @fast-link/react, or @fast-link/core, or when explicitly asked to navigate links on mouse press (pointerdown or mousedown). Touch input, prefetching, and general navigation performance requests alone are outside this skill's scope.
license: MIT
---

# Fast Link

Fast Link starts eligible primary-mouse link navigation on press. Each managed
link or region selects a `mode`: `immediate` (the Next default) navigates on
press; `release` prepares right after press and navigates on the accepted
click, so releasing away cancels; `native` keeps ordinary link behavior.

The installed README is the API reference:
`node_modules/@fast-link/next/README.md` for Next.js App Router, and the
`@fast-link/react` or `@fast-link/core` README for other frameworks. Read the
section for the interface you use. For upgrades from 0.0.x (`createFastLink`,
React `useFastLink`, `enabled`), read the 0.1.0 entry in the installed
package's `CHANGELOG.md`. This skill covers the decisions the README leaves to
you.

## Workflow

1. Read `package.json`, the lockfile, and for Next.js `next.config`
   (`basePath`, rewrites, `experimental.prepareNavigation`). Note the installed
   Next version.
2. Find existing Fast Link components, regions, hooks, and policies, and reuse
   one that fits.
3. For each target link, establish from code its anchor, click guards,
   per-link Link options, and router ownership.
4. Decide each link with the checklist below, then implement or review.
   Import only the packages' public entry points.
5. Report the changed scope, each check you ran, and the browser checks you
   did not run.

## Decision checklist

- **Native links**: submit, purchase, delete, sign-out, download, and
  route-handler links; links another app owns (rewrites, multi-zone); links
  you cannot classify.
- **Guarded links** (`onClick` confirm or validation): a release region accepts
  during click capture, before the link's `onClick`. An immediate region runs no
  guard, and an immediate `FastLink` runs only `onNavigate`, on press. Use a
  managed `FastLink` with `mode="release"`, whose `onClick` and `onNavigate` run
  first, or `data-no-fast-link` on the anchor.
- **Speed by destination**: on a route that's already prefetched or cached,
  immediate saves the time the button is held and release saves almost nothing.
  On a route that still needs a request at press time, release saves about as
  much as immediate. That includes a static route whose prefetch is in flight,
  never ran, expired, or was partial.
- **Immediate mode**: whenever you recommend or keep it, including by omitting
  `mode`, say that releasing away cannot cancel it, which fails WCAG 2.5.2
  Pointer Cancellation.
- **Release mode in Next.js**: preparation needs Next `16.5.0` or later, or
  `16.5.0-canary.42` or a later 16.5.0 prerelease, and
  `experimental: { prepareNavigation: true }`.
  Without both, say release mode is no faster than Next Link. Change the
  version or flag only with the user's agreement.
- **Interface**: `FastLink` for a link with its own options or a guard;
  `FastLinkRegion` for ordinary links sharing one mode and policy;
  `useFastLink` only when an existing renderer must own the anchor.
  `onFastNavigate` only observes and cannot cancel. `navigationPolicy` must be
  synchronous: a Promise is an invalid decision and falls back to document
  navigation. `useLinkStatus().pending` does not update for Fast Link
  navigations.
- **Custom renderers**: attach the hook's bindings to the element that renders
  the anchor (Next Link or the renderer's own `<a>`), not to a `next/link`
  `legacyBehavior` wrapper. Pass the caller's `onClickCapture`, `onNavigate`,
  and ref (as `forwardedRef`) into `useFastLink`, and spread the hook's bindings
  after the caller's props. If the renderer is not Next Link, keep client
  routing for keyboard, touch, and modified clicks with an `onClick` that honors
  `defaultPrevented` and modifier keys before calling the router, or state the
  loss.
- **Regions**: `FastLinkRegion` renders a `display: contents` div, so place it
  where a div is valid HTML, not directly inside `ul`, `ol`, `table`, or `p`.
  Pass the app's `basePath`. Place the region inside the DOM subtree it
  controls; links rendered in a portal or shadow root need their own region.
- **Anchor and region ownership**: a managed link (`FastLink`, `useFastLink`, or
  a controller on the anchor) owns its press over every region, in every mode. A
  `FastLink` or `useFastLink` without `mode` is immediate even inside a release
  or native region. An ordinary link takes its mode and policy from its closest
  region, whether that region is built on Next, React, or core.
  `data-no-fast-link` works on the anchor or the element where the press starts,
  not on an ancestor.
- **Custom adapters**: let the controller own pointer handling and
  eligibility. Attach the React binding's `ref` and call `suppressClick` from
  `onClickCapture` on the same element, in every mode. In release mode, also
  accept the click with `matchClick` and `consume()` in the adapter's click
  handler, as in the package README's release example. Route through the
  app's router with its base path removed, keeping search and hash.

## Verify

Run the project's typecheck, build, and browser checks from its package
scripts. In a browser:

- Release mode: press and hold; the URL stays until release, then one
  navigation runs. Press, move away, and release; nothing navigates.
- Immediate mode: navigation starts before release, with no second navigation.
- Keyboard and modified clicks keep their normal behavior. A guarded link's
  confirm still blocks navigation, and a `data-no-fast-link` link keeps its
  Link options.

Measure the application before claiming a speed-up.
