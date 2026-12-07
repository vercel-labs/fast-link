# ▲ Fast Link

Fast Link can start work for eligible same-origin link navigation when you
press the mouse, instead of waiting for the click. Choose a mode per link or
region:

| Mode                       | Behavior                                                                              | Speed gain                                     |
| -------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `immediate` (Next default) | Navigates on press. Releasing away can't cancel it.                                   | The whole press, on every route                |
| `release`                  | Prepares the route on press; navigates on the accepted click. Releasing away cancels. | Only route work that finishes during the press |
| `native`                   | Ordinary link behavior, including client routing.                                     | None                                           |

See [How much faster](#how-much-faster) and [Known limitations](#known-limitations)
before choosing.

Keep optimizing page speed and using prefetching. Fast Link doesn't fix slow
pages.

## When to use Fast Link

Use Fast Link for ordinary links between pages in your app, such as
documentation, product pages, dashboard views, and links to form or checkout
pages.

### Choose a mode

- `immediate`, the Next default: plain navigation links where pressing is
  enough to commit, such as navigation menus, docs sidebars, and pagination. On
  a route that's already prefetched or cached, it's the only mode faster than
  Next Link.
- `release`: links where releasing away must cancel (for example for WCAG Level
  A or AA), links whose click handlers must run first, and apps that rely on
  Chrome's soft-navigation reporting. On a route that still needs a request at
  press time, it's about as fast as immediate mode. That includes dynamic
  pages and static pages that aren't fully loaded yet; see
  [How much faster](#how-much-faster).

Release mode needs Next 16.5.0 or later with `experimental.prepareNavigation`.
See [Which mode to use](./packages/next/README.md#which-mode-to-use) for
details.

Keep ordinary click behavior for:

- Links that perform actions, such as submitting a form, placing an order, signing
  out, or deleting something.
- Links whose click handlers must run before navigation, such as validation or an
  unsaved-changes warning, unless they use `FastLink` in release mode.
- Links that open or toggle UI, such as a modal, menu, or tab.
- Downloads and links that need URL dragging.

Use `mode="native"` or `data-no-fast-link` to opt out of early navigation.

See [Known limitations](#known-limitations) for press timing and accessibility details.

## Choose a package

| Package                                 | Use it for                                      |
| --------------------------------------- | ----------------------------------------------- |
| [`@fast-link/next`](./packages/next/)   | Next.js App Router links and navigation regions |
| [`@fast-link/core`](./packages/core/)   | Plain DOM usage or a custom framework adapter   |
| [`@fast-link/react`](./packages/react/) | React lifecycle for a custom adapter            |

Start with `@fast-link/next` for a Next.js App Router application. Use the
React package only when building an adapter that `@fast-link/next` does not
provide.

Each package adds one layer:

- Core handles [presses and matching clicks](./packages/core/README.md#understand-event-ordering).
- React manages the [controller lifecycle](./packages/react/README.md#understand-the-hook-lifecycle).
- Next adds [routing and cancellation](./packages/next/README.md#understand-navigation-and-click-behavior).

## Requirements

Fast Link supports Node.js 22 or later. See the package READMEs for framework
requirements.

## Get started with the Next.js App Router

```sh
npm install @fast-link/next
```

Use `FastLink` for an App Router link:

```tsx
import { FastLink } from '@fast-link/next';

export function AccountLink() {
  return (
    <FastLink href="/account" replace scroll={false}>
      Account
    </FastLink>
  );
}
```

- Preserves Next Link options and synchronous `onNavigate` cancellation.
- Navigates primary mouse input on press. Use `mode="release"` to prepare after
  press and navigate on the accepted click.
- Keeps normal Link and browser behavior for other input methods.

Use `FastLinkRegion` when existing links share one navigation policy:

```tsx
import { FastLinkRegion } from '@fast-link/next';
import Link from 'next/link';

export function Navigation() {
  return (
    <FastLinkRegion>
      <nav>
        <Link href="/overview">Overview</Link>
        <Link href="/pricing">Pricing</Link>
      </nav>
    </FastLinkRegion>
  );
}
```

- Wrap the narrowest navigation region that shares one policy.
- Use `FastLink` for per-link options. It keeps its own mode, options, and
  policy inside a region.
- An ordinary link uses its closest region's mode and policy.
- Regions cannot read Next Link options from ordinary rendered anchors.

Before adopting either interface:

- Click-time guard on `FastLink`: use `mode="release"` or `mode="native"`.
- Click-time guard on an ordinary region link: add `data-no-fast-link`. Release
  regions accept during click capture, before child click handlers.
- For API routes or another application's pages, choose an explicit routing
  policy or opt out. Same origin does not imply App Router ownership.

More in the [`@fast-link/next` README](./packages/next/README.md):

- [Base paths](./packages/next/README.md#configure-a-nextjs-base-path)
- [Routing policies](./packages/next/README.md#route-links-across-application-boundaries)
- [Custom renderers](./packages/next/README.md#build-a-custom-renderer)

## How Fast Link handles input

Fast Link accepts unmodified primary-mouse `pointerdown` on eligible same-origin links.

- Native behavior: touch, pen, keyboard, middle, right, and modified clicks.
- Also native: downloads, external or hash-only URLs, non-`_self` targets,
  nested controls, and `data-no-fast-link` opt-outs.

See core's [eligibility rules](./packages/core/README.md#know-which-interactions-fast-link-accepts).

## Build another framework adapter

- `@fast-link/core` provides each accepted intent with the source anchor, its
  authored `href`, and a resolved same-origin `URL`.
- An adapter maps that intent to its router and remains responsible for
  history, scroll, route state, and transitions.
- Use `@fast-link/react` to bind a core controller to a React-owned element.
- See the [`@fast-link/core` README](./packages/core/README.md) for the DOM and
  navigation contracts.

## Agent skill

Each npm package includes the [Fast Link skill](skills/fast-link/SKILL.md) to help
coding agents integrate and review navigation. The skill uses the package's
version and changelog.

- Add the installed skill's path to your repository's agent instructions. For
  Next.js, use `node_modules/@fast-link/next/skills/fast-link/SKILL.md`.
- Use one copy, from the package your application imports: `@fast-link/next`,
  `@fast-link/react`, or `@fast-link/core`.
- In a monorepo, resolve the path from the workspace that installs the package.

## How much faster

Both accelerated modes start the route request when the button is pressed. Next
Link starts it at the click. So the time saved is roughly how long the button
was held:

- Immediate mode saves the press duration on every route, because it also
  navigates on press.
- Release mode saves the press duration, up to the route request's own time,
  on routes that still need a network trip. It navigates at the click, so a
  route that's already prefetched or cached gains almost nothing.
- A click with no measurable hold gains nothing in either mode.

Mode and runtime limits:

- With `@fast-link/next`, release mode prepares only on a
  [supported Next runtime](./packages/next/README.md#requirements); elsewhere it
  gains nothing.
- Native mode doesn't change navigation timing.

In a lab run with a 100 ms press over a 100 ms network round trip, both modes
rendered the next page about 100 ms sooner than Next Link whenever the route
still needed a request, including a prefetched dynamic route.

Release mode only matched Next Link on a static route whose prefetch had
already finished before the press, because nothing was left to load. A real
static route can still have work left at press time, and release mode speeds it
up when:

- its prefetch is still in flight
- its prefetch never ran
- its cached copy expired
- only part of the page was prefetched

Slow middleware on that request makes the gain larger, up to the length of the
press.

See the
[raw report](https://github.com/vercel-labs/fast-link/blob/e04cc0c41fb3e56a3bef41dfab05d7781c58c632/rtt-100/2cb36651f31d048c0ff5ee50c2960c7717718346/report.json),
[published results](docs/benchmarks.md#published-results) for the setup and
ranges, and [How we benchmark](docs/benchmarks.md) for the method and its
limits.

## Known limitations

### Immediate mode

- Releasing away doesn't cancel navigation, and Fast Link has no abort or undo.
- Immediate mode fails
  [WCAG 2.5.2: Pointer Cancellation (Level A)](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html);
  see [failure F101](https://www.w3.org/WAI/WCAG22/Techniques/failures/F101).
  Sites that need WCAG Level A or AA conformance should use `release` or
  `native` mode.
- An `onClick` guard can't cancel navigation, because navigation starts before
  click handlers run. On `FastLink`, `onNavigate` runs on press and can cancel.
  Opt other guarded links out with `data-no-fast-link`.
- The follow-up click is default-prevented but still propagates. Its handlers
  run only if the link is still mounted at release.
- Dragging away navigates without any click.
- A capture-phase `stopPropagation()` on clicks above the link, including a
  React ancestor's `onClickCapture`, stops the follow-up click before Fast Link
  can prevent it. If the link is still mounted at release, the browser then
  also performs a document navigation.
- Chrome doesn't report these navigations as
  [soft navigations](https://developer.chrome.com/docs/web-platform/soft-navigations),
  so monitoring tools can attribute later CLS and INP to the previous page.

### Release mode

Release mode keeps release-time cancellation and has no follow-up click to
suppress.

- The speed gain is smaller; see [How much faster](#how-much-faster).
- Preparation needs Next `16.5.0` or later, or `16.5.0-canary.42` or a later
  16.5.0 prerelease, with `experimental.prepareNavigation`. Without it, release
  mode routes at the click and gains nothing. See the
  [requirements](./packages/next/README.md#requirements).
- `FastLinkRegion` and `useFastLink` accept the click during capture, so child
  click handlers can't cancel it. `FastLink` runs `onClick` and `onNavigate`
  first.
- Releasing away discards Fast Link's prepared navigation but doesn't abort the
  route request Next already started.
- Chrome soft-navigation reporting depends on the Next version; see
  [soft-navigation reporting in Chrome](./packages/next/README.md#soft-navigation-reporting-in-chrome).

### Both accelerated modes

- Next.js `useLinkStatus().pending` doesn't update. Use route-level loading UI
  or [manage pending state in your app](./packages/next/README.md#pending-state).

## Upgrade from 0.0.x

Each package's 0.1.0 changelog lists every breaking change with its migration:
[`@fast-link/next`](./packages/next/CHANGELOG.md#010),
[`@fast-link/react`](./packages/react/CHANGELOG.md#010), and
[`@fast-link/core`](./packages/core/CHANGELOG.md#010).

- `@fast-link/next`: replace `enabled` with `mode`. Omitting `mode` keeps
  press-time navigation. See
  [Migrate from `enabled`](./packages/next/README.md#migrate-from-enabled).
- `@fast-link/react`: replace `useFastLink` with `useLinkInteraction`.
- `@fast-link/core`: replace `createFastLink` with `createLinkInteraction`.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup and contribution guidelines.

## License

[MIT](./LICENSE)
