# ▲ Fast Link

Fast Link can start work for eligible same-origin link navigation when you
press the mouse, instead of waiting for release. Choose a mode per link or
region:

| Mode                       | Behavior                                                                     |
| -------------------------- | ---------------------------------------------------------------------------- |
| `release`                  | Prepare after press; navigate on the accepted click. Releasing away cancels. |
| `immediate` (Next default) | Navigate on press. Moving away before release cannot cancel it.              |
| `native`                   | Leave navigation to the ordinary link, including client routing.             |

With `@fast-link/next`, release mode prepares after press only on a Next.js
runtime that supports navigation preparation; see the
[requirements](./packages/next/README.md#requirements). Elsewhere it routes at
the accepted click.

Keep optimizing page speed and using prefetching. Fast Link doesn't fix slow
pages.

## When to use Fast Link

Use Fast Link for ordinary links between pages in your app. Examples include
documentation, product pages, dashboard views, and links to form or checkout
pages. Immediate mode, the Next default, fits only links where pressing is enough to
commit to navigation. Elsewhere, opt into `mode="release"` or opt out.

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

Core handles [presses and matching clicks](./packages/core/README.md#understand-event-ordering).
React manages the [controller lifecycle](./packages/react/README.md#understand-the-hook-lifecycle).
Next adds [routing and cancellation](./packages/next/README.md#understand-navigation-and-click-behavior).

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
- Release mode navigates only on an accepted click and discards preparation on
  release away. Preparation through `@fast-link/next` requires the
  [supported experimental Next runtime](./packages/next/README.md#requirements).
- Immediate mode navigates on press. The follow-up click is default-prevented
  but still propagates; handlers run if still mounted at release. Dragging away
  can navigate without producing a click.

See core's [eligibility rules](./packages/core/README.md#know-which-interactions-fast-link-accepts).

Attach Fast Link to the narrowest navigation region that shares one policy.

## Build another framework adapter

`@fast-link/core` provides each accepted intent with the source anchor, its
authored `href`, and a resolved same-origin `URL`. An adapter maps that intent to
its router and remains responsible for history, scroll, route state, and
transitions.

Use `@fast-link/react` to bind a core controller to a React-owned element. See
the [`@fast-link/core` README](./packages/core/README.md) for the DOM and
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

## Performance benchmarks

The historical benchmark measured immediate mode's press-time navigation with a
configured **85 ms mouse hold** for every variant; that setting is not a
typical-user gain or evidence of faster JavaScript execution. No published
measurement covers release mode yet.

See [How we benchmark](docs/benchmarks.md) for the manual procedure and measurement
limits. The [historical raw report](https://github.com/vercel-labs/fast-link/blob/fd4e030beb2f62dbf785b1066b564bccec43bcf0/local/fe6fd78dfb572725fccd5b37f555f61b536dda95/report.json)
records source revision `fe6fd78dfb572725fccd5b37f555f61b536dda95`, measured on one
Apple M4 Pro running macOS in five alternating batches. These controlled lab
measurements do not establish typical-user gains. Read the samples, ranges,
conditions, and environment in the report before using it to support a claim.

## Known limitations

- Next.js `useLinkStatus().pending` does not update during early navigation.
- Use route-level loading UI or [manage pending state in your app](./packages/next/README.md#pending-state).

In immediate mode, Fast Link starts mouse navigation on press. Moving away
before release won't cancel it, and Fast Link provides no built-in abort or
undo. Sites requiring WCAG Level A or AA conformance should not use immediate
mode, the Next default; select `mode="release"` or `mode="native"`. Release mode
keeps release-time cancellation, but opting into it doesn't by itself establish
conformance.

Immediate mode is an accessibility limitation under
[WCAG 2.5.2: Pointer Cancellation (Level A)](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html).
See [failure F101](https://www.w3.org/WAI/WCAG22/Techniques/failures/F101) for activation on press without cancellation or reversal.

Chrome may not detect Fast Link's client-side navigations as
[soft navigations](https://developer.chrome.com/docs/web-platform/soft-navigations).
Monitoring tools that rely on this detection can attribute subsequent CLS and INP
to the previous page. See
[soft-navigation reporting in Chrome](./packages/next/README.md#soft-navigation-reporting-in-chrome)
for the cases tested with `@fast-link/next`. When monitoring relies on this
reporting, select `mode="release"`.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup and contribution guidelines.

## License

[MIT](./LICENSE)
