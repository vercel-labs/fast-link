# ▲ @fast-link/next

`FastLink`, `FastLinkRegion`, and `useFastLink` start App Router navigation
work on mouse press. Each takes a `mode`:

- `immediate` (the default) navigates on press.
- `release` prepares on press and navigates on the click.

See [Choose a navigation mode](#choose-a-navigation-mode).

For press timing and opt-outs, see
[when to use Fast Link](https://github.com/vercel-labs/fast-link#when-to-use-fast-link).

[Install](#install-the-package) · [Choose an interface](#choose-an-interface) ·
[Modes](#choose-a-navigation-mode) ·
[One link](#configure-one-link) · [Regions and base paths](#add-fast-link-to-a-navigation-region) ·
[Navigation and pending state](#understand-navigation-and-click-behavior) ·
[Routing policies](#route-links-across-application-boundaries) ·
[Custom renderers](#build-a-custom-renderer) · [API reference](#api-reference)

See the [runtime limitations](https://github.com/vercel-labs/fast-link#known-limitations).

## Requirements

Supports Node.js 22 or later, with stable Next.js 16, Next `16.5.0-canary.42`
or a later 16.5.0 prerelease, and React 19 (`>=19 <20`).
Requires the Next.js App Router.

Release mode prepares on press only when both are true:

- The router provides `experimental_prepare` (Next `16.5.0` or later, or
  `16.5.0-canary.42` or a later 16.5.0 prerelease).
- `next.config` sets `experimental: { prepareNavigation: true }`.

Fast Link detects the API at runtime. Without the API, or if preparation
throws, release mode routes at the accepted click, with no speed gain.

Preparation is experimental and tested with Next `16.5.0`.

### Soft-navigation reporting in Chrome

- Immediate mode: Chrome doesn't report these navigations, because they start
  on press, before the click where Chrome starts tracking one.
- Release mode: Chrome 158 reports these navigations as soft navigations with
  Next `16.5.0` or later, or `16.5.0-canary.63` or a later 16.5.0 prerelease
  (tested with `16.5.0`). With preparation on `16.5.0-canary.42` through `canary.62`,
  Chrome 157 and 158 miss a navigation that commits while the prepared
  response is still streaming, such as a slow destination.

When Chrome misses a soft navigation, monitoring tools can attribute later CLS
and INP to the previous page. If monitoring relies on this reporting, use
release mode on a version listed above.

## Install the package

```sh
npm install @fast-link/next
```

The [Fast Link agent skill](https://github.com/vercel-labs/fast-link#agent-skill)
is included at `skills/fast-link/SKILL.md`.

## Choose an interface

| Interface        | Use it for                                    |
| ---------------- | --------------------------------------------- |
| `FastLink`       | One App Router link with its own Link options |
| `FastLinkRegion` | Existing links sharing one navigation policy  |
| `useFastLink`    | A custom component that renders the anchor    |

## Choose a navigation mode

Every interface accepts `mode`:

| Mode                  | Behavior                                                                             | Speed gain                                     |
| --------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------- |
| `immediate` (default) | Navigates on mouse press. Releasing away or a later click can't cancel it.           | The whole press, on every route                |
| `release`             | Prepares after mouse press; navigates on the accepted click. Releasing away cancels. | Only route work that finishes during the press |
| `native`              | Leaves navigation to Next Link or the renderer, including client routing.            | None                                           |

```tsx
<FastLink href="/pricing">Navigate on press</FastLink>
<FastLink href="/pricing" mode="release">Prepare after press, navigate on click</FastLink>
<FastLink href="/pricing" mode="native">Ordinary Next Link behavior</FastLink>
```

- Release mode saves less because it still navigates at the click. A
  prefetched or cached route has nothing left to overlap.
- Without [preparation support](#requirements), release mode gains nothing.
- See the
  [lab measurements](https://github.com/vercel-labs/fast-link#how-much-faster).

### Which mode to use

Decide by what the link does first, then by how its destination loads:

- `native`: links that perform actions, such as submitting, purchasing,
  deleting, or signing out, and links that open UI, download files, or need URL
  dragging.
- `release`:
  - Links where releasing away must cancel, for example for WCAG Level A or AA.
  - Links with click handlers that must run before navigating.
  - Apps that rely on Chrome's soft-navigation reporting.
  - Links to routes that still need a request at press time, where it saves
    about as much as immediate mode. That includes dynamic or slow pages, and
    static pages that aren't fully loaded yet (see below).
- `immediate`: plain navigation links where pressing is enough to commit, such
  as navigation menus, docs sidebars, and pagination. On a route that's already
  prefetched or cached, it's the only mode faster than Next Link.

A static route still needs a request at press time, so release mode is faster
than Next Link there too, when:

- Its prefetch is still in flight, for example right after the link scrolls
  into view. Next Link prefetches when a link enters the viewport.
- Its prefetch never ran, for example with `prefetch={false}`.
- Its cached copy expired. Next keeps static pages for 5 minutes by default
  (`staleTimes.static`).
- Only part of the page was prefetched, for example a static shell with dynamic
  sections under partial prerendering.

Middleware runs on that request, so slow middleware makes it longer and release
mode saves more, up to the time the button is held.

Release mode needs [preparation support](#requirements). Without it, release
mode is no faster than Next Link, so choose between `immediate` and `native`.

- Every mode leaves touch, pen, keyboard, and modified input native.
- Changing `mode` doesn't remount the link.

### Immediate mode tradeoffs

- Releasing away can't cancel navigation. Sites that need WCAG Level A or AA
  conformance should use `release` or `native`; see the
  [accessibility limitation](https://github.com/vercel-labs/fast-link#known-limitations).
- `onNavigate` runs on press, before policy and navigation, and can cancel with
  `preventDefault()`. Click handlers can't, because they run after navigation
  starts.
- The follow-up click is default-prevented, even when `onNavigate` cancels or
  throws, and still propagates.
- Regions have no press guard. Add `data-no-fast-link` to a region link that
  needs one.
- Avoid capture-phase `stopPropagation()` on clicks above immediate links,
  including a React ancestor's `onClickCapture` (the App Router hydrates on
  `document`). It stops the follow-up click before Fast Link can prevent it, so
  a link still mounted at release also performs a document navigation.
- Chrome doesn't report these navigations as soft navigations; see
  [soft-navigation reporting](#soft-navigation-reporting-in-chrome).

### Release mode tradeoffs

- The speed gain is smaller, as described above.
- `FastLink` runs your `onClick`, Next Link's checks, and your `onNavigate`
  before navigating. Regions and `useFastLink`
  [accept during click capture](#leave-one-region-link-on-its-normal-path), so
  child click handlers can't cancel.
- Releasing away discards Fast Link's prepared navigation but doesn't abort the
  route request Next already started.

### Migrate from `enabled`

`mode` replaces `enabled`. Omitting `mode` keeps press-time navigation.

| Before               | After                                    |
| -------------------- | ---------------------------------------- |
| `enabled={false}`    | `mode="native"`                          |
| `enabled={isFast}`   | `mode={isFast ? 'immediate' : 'native'}` |
| `enabled` or omitted | Omit `mode`, or use `mode="immediate"`   |

## Configure one link

Use `FastLink` when one link needs its own Next.js behavior:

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

- Supports [Next Link options](#fastlink), including object `href`.
- Runs caller `onNavigate` before navigating; in release mode, `onClick` runs
  first too.
- Preserves Next Link prefetching and native activation.
- Keeps its own mode, options, and policy inside every `FastLinkRegion`,
  including in native mode. A `FastLink` without `mode` uses immediate even
  inside a release or native region.

## Add Fast Link to a navigation region

Wrap existing `next/link` or anchor elements that share one navigation policy:

```tsx
import { FastLinkRegion } from '@fast-link/next';
import Link from 'next/link';

export default function Navigation() {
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
- Regions cannot read Next Link options from ordinary rendered anchors.
- An ordinary link uses its closest region's mode and policy, so an
  accelerated region works inside a native one.
- Server Components can pass the link subtree as children.
- The wrapper is a `display: contents` div, with no layout box.
  Keep a semantic element such as `nav` inside it.

### Configure a Next.js base path

Match the `basePath` configured in `next.config`:

```tsx
import { FastLinkRegion } from '@fast-link/next';
import Link from 'next/link';

export function DocsNavigation() {
  return (
    <FastLinkRegion basePath="/docs">
      <nav>
        <Link href="/overview">Overview</Link>
      </nav>
    </FastLinkRegion>
  );
}
```

- Next Link renders `/docs/overview`.
- The region passes `/overview` to App Router, which adds `/docs` back.
- Omitting the region's configured base path can produce `/docs/docs/overview`.
- One exact prefix is removed. `/docs` becomes `/`; `/docs-extra` stays unchanged.
- Plain anchors need the base path in their `href` for native navigation.
- No app base path: omit the prop (default `''`).
- `FastLink` uses its authored destination; it has no `basePath` prop.

### Leave one region link on its normal path

Add `data-no-fast-link` when an ordinary link's click-time behavior or Link
options must run:

```tsx
import Link from 'next/link';

export function AccountLink() {
  return (
    <Link href="/account" data-no-fast-link replace scroll={false}>
      Account
    </Link>
  );
}
```

- Opt out for click-time guards or Link options the region cannot read.
- In release mode, regions and `useFastLink` accept during click capture, after
  their supplied guards. Later child handlers cannot veto that navigation; use
  `FastLink` when they must run first.
- Define callbacks in a Client Component.

## Understand navigation and click behavior

### Release-mode navigation

1. When preparation is available, Fast Link checks the navigation policy in
   the task after an eligible mouse press.
2. If the policy chooses App Router navigation, Fast Link prepares the
   destination without changing the URL, history, or page content. A click
   accepted before that task routes without preparation.
3. On click, `FastLink` runs your `onClick`, Next Link's checks, and your
   `onNavigate`; either callback can cancel.
4. Navigation then uses the latest policy, history, scroll, and transition
   options. Fast Link reuses preparation only when the router and destination
   still match.

| Condition                                                  | Navigation                                                                                                     |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Managed `onClick` or `onNavigate` calls `preventDefault()` | Cancel navigation; skip click-time policy and observation. A press-time policy call may already have occurred. |
| No `navigationPolicy`                                      | Use the current App Router.                                                                                    |
| Policy chooses `{ kind: 'router' }`                        | Use Next's destination and history method, with an optional scroll override.                                   |
| Policy chooses `{ kind: 'document', method }`              | Load the validated URL using document `assign` or `replace`.                                                   |

- For uncanceled navigation, `onFastNavigate(intent, decision)` observes the
  selected decision before navigation is attempted.
- Policy cannot cancel navigation or rewrite the router destination or history
  method.
- Release away, drag, cancellation, root replacement, and unmount discard
  preparation. A click stopped before Next Link's handler keeps the browser's
  default navigation unless the stopping handler also prevents default.

### Input that stays native

Native behavior remains for:

- Touch, pen, keyboard, modified and non-primary clicks.
- Downloads, external or hash-only URLs, non-`_self` targets, nested controls,
  and `data-no-fast-link` opt-outs.

See core's [eligibility rules](https://github.com/vercel-labs/fast-link/tree/main/packages/core#know-which-interactions-fast-link-accepts).
Use `mode="native"` to keep normal link behavior.

### Pending state

- `useLinkStatus().pending` does not update. Public App Router calls cannot set
  Next Link's pending state.
- Use route-level loading UI, or manage pending state in your app.
- Start app-owned state in `onFastNavigate`. It reports an attempt, not completion.
- Clear it on completion. Reset it on failure, cancellation, and unmount.

## Route links across application boundaries

Supply a policy when the current App Router does not own every same-origin
destination. Bind the policy once in reusable Client Component wrappers:

```tsx
'use client';

import {
  FastLink,
  FastLinkRegion,
  type FastLinkProps,
  type FastLinkRegionProps,
  type FastNavigationPolicy,
} from '@fast-link/next';
import { forwardRef } from 'react';

const ownedPaths = new Set(['/overview', '/pricing']);

const navigationPolicy: FastNavigationPolicy = (intent, proposed) => {
  const route = new URL(proposed.destination, intent.url);
  return ownedPaths.has(route.pathname)
    ? { kind: 'router' }
    : { kind: 'document', method: 'assign' };
};

export const AppLink = forwardRef<
  HTMLAnchorElement,
  Omit<FastLinkProps, 'navigationPolicy'>
>(function AppLink(props, ref) {
  return <FastLink {...props} ref={ref} navigationPolicy={navigationPolicy} />;
});

export function AppRegion(
  props: Omit<FastLinkRegionProps, 'navigationPolicy'>,
) {
  return <FastLinkRegion {...props} navigationPolicy={navigationPolicy} />;
}
```

In this example:

- Both wrappers use the same navigation policy.
- `AppLink` forwards the caller's ref and Link options.
- `AppRegion` forwards region props, including `basePath`, `mode`, and
  `onFastNavigate`.
- An ordinary link inside `AppRegion` uses the region policy, while `AppLink`
  uses its own policy and Link options.

Fast Link applies `navigationPolicy` only to accepted early mouse navigation:

- Preserve the application's normal routing across application boundaries for
  keyboard and touch activation too.
- Fast Link does not infer ownership from paths or metadata. Classify foreign
  or unknown ownership as document navigation.

A policy must be synchronous and side-effect-free, and must read current
metadata on each call:

- Immediate mode calls it once on press, after `onNavigate`.
- Release mode calls it in the task after an eligible press when preparation
  is available and the click has not been accepted yet, and again after
  accepted-click guards.
- Native mode never calls it.

Move analytics, state updates, and other effects to `onNavigate` or
`onFastNavigate`, which runs once per accepted navigation attempt.

### Failure behavior

| Failure                                                                    | Behavior                                                                 |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Preparation throws (release mode)                                          | Navigation still waits for the click.                                    |
| `navigationPolicy` throws or returns an invalid decision during navigation | Attempt `location.assign()` with the captured URL, then throw the error. |
| `onFastNavigate` throws                                                    | Still attempt navigation, then throw the error.                          |
| Router navigation throws                                                   | Throw the error without retrying through document navigation.            |

If navigation also throws, its error takes precedence. Extra decision properties
are ignored.

## Build a custom renderer

Prefer `FastLink` for reusable wrappers that forward refs and Link props. Use
`useFastLink` when an existing renderer must control the anchor, prefetching,
click handlers, or pending state:

```tsx
'use client';

import { useFastLink, type UseFastLinkOptions } from '@fast-link/next';
import Link from 'next/link';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';

type AppLinkProps = Omit<
  ComponentPropsWithoutRef<typeof Link>,
  'as' | 'legacyBehavior'
> &
  Pick<UseFastLinkOptions, 'mode'>;

export const AppLink = forwardRef<HTMLAnchorElement, AppLinkProps>(
  function AppLink({ mode, ...props }, forwardedRef) {
    const attach = useFastLink({
      ...props,
      mode,
      forwardedRef,
    });

    return <Link {...props} {...attach} />;
  },
);
```

- In immediate mode the hook runs `onNavigate` and navigates on press.
- In release mode the hook prepares after press and
  [accepts during click capture](#leave-one-region-link-on-its-normal-path),
  after the supplied `onClickCapture` and `onNavigate` guards.
- If a guard changes the mode, the anchor's ownership, or its attachment before
  acceptance, the hook leaves the click to the renderer.

The renderer must:

- Forward both bindings to its anchor. Pass its capture handler into the hook
  and spread the bindings last, so that handler runs before acceptance.
- Honor `defaultPrevented` and keep its native activation path.

Add `onFastNavigate` to maintain application pending state when route-level
loading UI is not enough.

## API reference

### Options shared by links, regions, and hooks

| Option             | Type                         | Default       | Behavior                                                 |
| ------------------ | ---------------------------- | ------------- | -------------------------------------------------------- |
| `mode`             | `LinkMode`                   | `'immediate'` | `'immediate'`, `'release'`, or `'native'`                |
| `navigationPolicy` | `FastNavigationPolicy`       | None          | Pure classification of App Router or document navigation |
| `onFastNavigate`   | `(intent, decision) => void` | None          | Observes the frozen decision before navigation           |

- `onFastNavigate` cannot change the selected action.
- Its return value is ignored, and navigation is still attempted if it throws.

### `FastLink`

`FastLinkProps` includes `next/link` props except `as` and `legacyBehavior`,
plus the shared options above. `href` is required.

- Fast navigation preserves `replace`, `scroll`, and `transitionTypes` options.
- `transitionTypes` follows the installed `next/link` types. It is omitted from
  hook options on Next versions that do not declare it.
- `onNavigate` can cancel before click-time policy, observation, or navigation;
  preparation-time classification may already have run.
- In immediate mode, `onNavigate` runs on press instead.

### `FastLinkRegion`

| Prop               | Type                         | Default       | Behavior                                          |
| ------------------ | ---------------------------- | ------------- | ------------------------------------------------- |
| `children`         | `ReactNode`                  | Required      | Supplies the existing link subtree                |
| `basePath`         | `string`                     | `''`          | Removes one matching prefix before `router.push`  |
| `mode`             | `LinkMode`                   | `'immediate'` | Selects the mode for ordinary links in the region |
| `navigationPolicy` | `FastNavigationPolicy`       | None          | Selects App Router or document navigation         |
| `onFastNavigate`   | `(intent, decision) => void` | None          | Observes the selected decision before navigation  |

An ordinary link uses its closest region. A managed `FastLink` or `useFastLink`
anchor owns its press before every containing region, in every mode.

### `useFastLink`

`useFastLink(options)` returns stable `{ ref, onClickCapture }` bindings for an
application-owned anchor. Spread both on that anchor after other props. It accepts:

- Required `href`, plus `replace`, `scroll`, `onNavigate`, and version-supported
  `transitionTypes` from `next/link`.
- The shared `mode`, `navigationPolicy`, and `onFastNavigate` options.
- `forwardedRef` for composing an anchor ref.
- `onClickCapture`, which runs before acceptance and can cancel with `preventDefault()`.

Behavior:

- In release mode, the supplied `onNavigate` guard runs after `onClickCapture`
  for matching clicks.
- The renderer owns native activation, prefetching, and pending UI. It must
  honor `defaultPrevented` so a capture-accepted click does not navigate twice.
- Committed option changes preserve valid preparation.
- Replacing the root or unmounting destroys the controller and cleans up
  composed refs.

### Navigation policy types

`FastNavigationPolicy(intent, proposed)` runs synchronously without side effects and returns a
`FastNavigationDecision`. `FastRouterProposal` describes the route the adapter
would take without policy:

| Proposal field | Type                   | Value                               |
| -------------- | ---------------------- | ----------------------------------- |
| `destination`  | `string`               | The computed App Router destination |
| `method`       | `'push' \| 'replace'`  | The proposed history method         |
| `scroll`       | `boolean \| undefined` | The proposed scroll behavior        |

- `intent.url` is the resolved URL, including any base path.
- A region's `destination` removes its `basePath`. With `basePath="/docs"`, a
  link to `/docs/overview?tab=1` proposes `/overview?tab=1`.
- A `FastLink` or `useFastLink` destination is its authored `href`.
- For an object `href`, the destination is the `pathname` with the rendered
  search and hash, or the resolved URL when the object sets `protocol` or
  `host`.

| Decision                                  | Action                                                       |
| ----------------------------------------- | ------------------------------------------------------------ |
| `{ kind: 'router' }`                      | Use the proposed route and scroll behavior                   |
| `{ kind: 'router', scroll: false }`       | Use the proposed route and preserve scroll position          |
| `{ kind: 'document', method: 'assign' }`  | Load the validated URL with a new history entry              |
| `{ kind: 'document', method: 'replace' }` | Load the validated URL and replace the current history entry |

A policy can override only router scroll behavior. It cannot replace the
destination, history method, or transition settings.

### Exports

`@fast-link/next` exports `FastLink`, `FastLinkRegion`, `useFastLink`,
`FastLinkProps`, `FastLinkRegionProps`, `UseFastLinkOptions`,
`FastRouterProposal`, `FastNavigationPolicy`, `FastNavigationDecision`,
`FastLinkIntent`, and `LinkMode`.
