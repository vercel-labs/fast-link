# Routing decisions

Read this when same-origin links can leave the current application, or when
building a navigation adapter that chooses between a router and document
navigation.

## Establish router ownership

Derive ownership from the application's routing configuration or an existing
ownership resolver, such as rewrites to another application. Treat foreign or
unknown ownership as document navigation, and classify every route as owned
only when the configuration shows it.

Next.js links and regions accept `navigationPolicy(intent, proposed)`. The
proposal contains the computed router destination, history method (`push` or
`replace`), and optional scroll behavior. Use those values when consulting the
application's routing contract. The intent also contains the source anchor,
authored href, and resolved URL.

Match the resolver's verified input contract:

- Deployed URL: `intent.url`, including any base path.
- Router-relative path: the appropriate `proposed.destination`. A region with
  `basePath="/docs"` turns `/docs/overview?tab=1` into `/overview?tab=1`.

Check existing callers and routing configuration before transforming prefixes.

## Choose a supported decision

The policy runs synchronously, without side effects, and returns one of the
decisions below. Release mode can call it twice per gesture: on press, when
Next preparation is available, and again after the click guards. Immediate
mode calls it once on press, after `onNavigate`. Native mode never calls it.
Read current routing data on every call.

| Decision                                  | Effect                                                           |
| ----------------------------------------- | ---------------------------------------------------------------- |
| `{ kind: 'router' }`                      | Use the proposed router navigation                               |
| `{ kind: 'router', scroll: false }`       | Use the proposed route and preserve scroll position              |
| `{ kind: 'document', method: 'assign' }`  | Load the validated URL with a new history entry                  |
| `{ kind: 'document', method: 'replace' }` | Load the validated URL while replacing the current history entry |

- Router decisions can override `scroll`, but not the destination, history
  method, or transition settings.
- Document decisions use the captured validated URL. Choose `assign` or `replace`
  from the application's history requirement.

Policies cannot cancel, defer, or replace the destination. Use synchronous
managed-link `onNavigate` cancellation for validation, select `mode="release"`
for click-time checks, or opt out.

Use `onFastNavigate(intent, decision)` for observation before navigation.
It cannot change or cancel the selected action.

Throwing is not cancellation: policy failures attempt document navigation, and
observer failures still permit navigation. The installed core README's "Share
navigation decisions in an adapter" section has validation, callback ordering,
document fallback, and error precedence.

## Bind the policy in a Next.js application

Use this pattern when verified application behavior or route ownership requires
an adapter. Extend an existing link boundary when present. Simple Next Link
consumers can use direct imports without introducing wrappers or policies. Bind
a needed policy inside a Client Component so Server Components can use the
adapter with serializable props and children.

The example assumes a client-safe `ownsRoute(url: URL): boolean` resolver that
takes the full deployed URL, including any base path, and returns `false` for
foreign or unknown ownership. If the actual resolver expects a router-relative
path, use the appropriate `proposed.destination`, as above.

This example binds the policy for early mouse navigation. Preserve the
application's existing routing for native activation, including keyboard and
touch; the policy does not replace that behavior.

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

import { ownsRoute } from './route-ownership';

const navigationPolicy: FastNavigationPolicy = (intent, proposed) =>
  ownsRoute(intent.url)
    ? { kind: 'router' }
    : {
        kind: 'document',
        method: proposed.method === 'replace' ? 'replace' : 'assign',
      };

export const AppLink = forwardRef<
  HTMLAnchorElement,
  Omit<FastLinkProps, 'navigationPolicy'>
>(function AppLink(props, ref) {
  return <FastLink {...props} ref={ref} navigationPolicy={navigationPolicy} />;
});

export function AppLinkRegion(
  props: Omit<FastLinkRegionProps, 'navigationPolicy'>,
) {
  return <FastLinkRegion {...props} navigationPolicy={navigationPolicy} />;
}
```

Implement only the exports the application needs. `AppLink` preserves Link
props and the caller's ref. `AppLinkRegion` forwards region options, including
`mode` and the application's `basePath` when supplied. Bind the policy to each
integration that needs it: a managed link does not inherit its containing
region's policy, and a native inner region means no outer policy runs for its
links.

When native activation needs a document fallback, keep or add that handling in
the component adapter's `onClick`. Run the caller's handler first and honor
`event.defaultPrevented` before routing, so an accepted early press does not
navigate again on release. Preserve the application's rules for keyboard,
modified clicks, downloads, and targets. Verify those native paths separately.

Use `navigationPolicy` to select early router or document navigation, rather
than canceling in `onNavigate` and navigating as a side effect. `onNavigate`
runs on both early and native Link navigation. A native fallback alone does
not require a custom renderer or `useFastLink`.

## Custom adapters

Call `runFastNavigation(intent, options)` from `@fast-link/core` with:

- `defaultRouterDecision`, used only when `policy` is absent.
- `policy`, an optional callback without arguments.
- `observe`, an optional callback for the selected decision.
- `route`, a callback that runs router navigation.

Capture the application's intent and proposed route in those callbacks. The
adapter supplies `defaultRouterDecision`; core does not infer router ownership.
