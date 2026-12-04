# Next.js App Router integration

Read this for Fast Link work in a Next.js application, before selecting an
integration or imports. Verify the target uses App Router and that its Next.js
and React versions satisfy the installed package's peer range. Pages Router
is outside `@fast-link/next`'s support; retain its existing navigation while
establishing a supported integration.

Import public exports from `@fast-link/next`; Fast Link needs no private
Next.js modules. Before using an option this reference does not cover, check
the installed README (`node_modules/@fast-link/next/README.md`), which has the
full API, lab measurements, and failure ordering.

Every entry point accepts `mode`, and omitting it keeps the press-time
navigation of earlier versions. Choose each link's mode with
[Choose a mode for each link](../SKILL.md#choose-a-mode-for-each-link) before
selecting an option below; an adapter does not make a release-time guard safe
to move to press.

## Select the integration first

1. **Reuse an applicable Fast Link integration.** Verify that its routing and
   rendering contracts match this application, then use that application
   entry point. If an option is missing, extend the existing integration
   within scope before creating a parallel wrapper or bypassing it.
2. **If none exists, inspect the current link boundary and routing.** For direct
   `next/link` usage with straightforward routing and no additional application
   behavior, use public `@fast-link/next` components directly. A direct import
   alone does not prove simplicity: check routing configuration and handlers.
3. **Preserve custom link boundaries.** For an application or shared-library
   Link, retain its consumer contract and integrate at that boundary with Fast
   Link components. A styling-only Link can remain unchanged inside a region
   after verifying its rendering, handlers, per-link options, and routing are
   compatible. A custom import alone requires neither a policy nor a hook.
4. **Bind required application behavior.** When route ownership or other
   required navigation behavior exists, bind it in the application integration
   with [Routing decisions](routing.md), even if current consumers import
   `next/link` directly.

Within the selected integration, use managed `FastLink` for per-link options
and click guards, or a region for ordinary links sharing one navigation policy.
Choose the narrowest compatible region. Use supported component composition
before the [custom-renderer hook](#custom-renderers), which requires a
demonstrated renderer constraint. Keep one anchor per link.

The direct imports below illustrate simple routing or implementation inside an
application adapter. Consumers reuse the application entry point when one applies.

## Regions for ordinary links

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

A Server Component can pass the subtree as children. The region renders a
`display: contents` div; retain a semantic element such as `nav` inside it.
Keep the wrapper where a div is valid HTML: not directly inside `ul`, `ol`,
`table`, or `p`. Wrap the list instead of its items.

`FastLinkRegion` leaves prefetching to its child links. Each Next Link keeps
its native prefetch behavior and its own `prefetch` setting.

Ordinary links push history. Regions built on core or React link interaction
controllers follow the same closest-region rule as `FastLinkRegion`. The region
cannot read React Link props from the rendered anchor. For a link with
`replace`, `scroll`, `onNavigate`, `transitionTypes`, or another per-link
navigation requirement, choose a managed `FastLink` or add `data-no-fast-link`
to retain normal Link handling.

A release region accepts during click capture, before descendant click
handlers; those handlers run afterward and cannot veto it. An immediate region
navigates on press and has no press guard. A descendant React
`onPointerDownCapture` can stop or prevent the press before the region's native
listener runs.

For apps with a Next.js base path:

- Pass the configured value to `FastLinkRegion`, e.g. `basePath="/docs"`.
- The region strips one matching prefix before App Router adds it.
  Omitting the prop can produce `/docs/docs/overview`.
- Plain anchors need `/docs` in their authored href for native activation.
- `FastLink` uses its authored Link destination; it has no `basePath` prop.

Without a base path, omit the prop (default `''`).

## Managed links and cancellation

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

`FastLink` renders Next Link and inherits its native prefetch behavior,
including the `prefetch` setting. Its early path supports object `href`,
`replace`, `scroll`, `transitionTypes`, and synchronous
`onNavigate` cancellation. Calling the event's `preventDefault()` in
`onNavigate` cancels before click-time policy evaluation, observation, and
navigation. Define callback props in a Client Component.

- Immediate mode: `onNavigate` runs on press and is the only guard. An
  `onPointerDown` bubble guard or `onClick` cannot cancel navigation that
  already started, and the follow-up click stays prevented even when
  `onNavigate` cancels or throws.
- Release mode: `FastLink` navigates after the caller's `onClick`, Next Link's
  checks, and `onNavigate`; any of them can cancel.

`onFastNavigate` is an observer: its return value is ignored and navigation is
still attempted if it throws.

`FastLink` does not accept `as` or `legacyBehavior`. Render such links with
plain `next/link`, and add `data-no-fast-link` if a containing region would
otherwise handle them.

## Custom renderers

Use `useFastLink` as the last option when neither a region nor a `FastLink`
wrapper fits. For example, an existing design-system renderer may need per-link
navigation options that a region cannot honor, while providing no way to render
through `FastLink`. Polymorphic output alone does not require the hook when its
anchor branch can render `FastLink`; the hook fits when the existing renderer
must own that root. Verify the actual rendering and ref contracts first.

Custom styles, refs, prefetch settings, handlers, and application-owned pending
UI alone do not require the hook; use the component props and wrappers when
they meet those needs. The hook does not restore Next Link's internal pending
state or make click-time guards safe for early navigation.

The example below assumes an existing `AppLinkRenderer` that accepts Next Link
props, forwards its ref to an anchor, and must retain its rendering behavior:

```tsx
'use client';

import { useFastLink, type UseFastLinkOptions } from '@fast-link/next';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';

import { AppLinkRenderer } from './app-link-renderer';

type CustomLinkProps = ComponentPropsWithoutRef<typeof AppLinkRenderer> &
  Pick<UseFastLinkOptions, 'mode' | 'navigationPolicy' | 'onFastNavigate'>;

export const CustomLink = forwardRef<HTMLAnchorElement, CustomLinkProps>(
  function CustomLink(
    { mode, navigationPolicy, onFastNavigate, ...props },
    forwardedRef,
  ) {
    const attach = useFastLink({
      ...props,
      mode,
      navigationPolicy,
      onFastNavigate,
      forwardedRef,
    });
    return <AppLinkRenderer {...props} {...attach} />;
  },
);
```

Pass the renderer's routing props and the caller's `onClickCapture` and
`onNavigate` into the hook, and compose the caller's ref through
`forwardedRef`. The returned `ref` and `onClickCapture` replace the caller's on
the renderer. Verify that the renderer forwards both
`ref` and `onClickCapture` to the same DOM element. Spread the bindings last to
retain handler composition. The hook requires `href` and an anchor root; it
does not accept `as` or `legacyBehavior`. In release mode it accepts during
click capture after the supplied `onClickCapture` and `onNavigate`; later child
handlers cannot veto. In immediate mode it runs `onNavigate` on press.

The hook adds early mouse navigation only. When the renderer is a plain anchor
rather than Next Link, keyboard, touch, and modified activation load the
document and nothing prefetches. Keep client routing for those paths, for
example an `onClick` that runs the caller's handler, honors
`event.defaultPrevented` and modifier keys, then calls the router, or state the
loss to the user.

Committed option and mode changes preserve a pending follow-up click. Root replacement
and unmount destroy the controller and clean up composed refs.

## Pending state

Fast Link uses public router calls, which do not set Next Link's internal
`useLinkStatus().pending`. Use route-level loading UI or application-owned
pending state updated by `onFastNavigate`; define how that state completes or
resets in the application.
