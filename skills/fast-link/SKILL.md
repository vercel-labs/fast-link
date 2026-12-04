---
name: fast-link
description: Fast Link early mouse navigation for links. Integrate, migrate, troubleshoot, or review it when Fast Link is named, when the project uses or is adopting @fast-link/next, @fast-link/react, or @fast-link/core, or when explicitly asked to navigate links on mouse press (pointerdown or mousedown). Touch input, prefetching, and general navigation performance requests alone are outside this skill's scope.
license: MIT
---

# Fast Link

Fast Link starts eligible primary-mouse link navigation on press. Each managed
link or region selects a `mode`:

- `immediate`, the Next default: navigate on press.
- `release`: prepare right after press, navigate on the accepted click.
  Releasing away cancels.
- `native`: ordinary link behavior, including client routing.

Where the installed package's types or docs disagree with this skill, follow
the package. Open its README only for an option or behavior this skill does
not cover.

## Inspect the consumer

1. Read the manifests and lockfile: the installed Fast Link package and
   version, and for Next.js the Next and React versions and `next.config`
   (`basePath`, rewrites, `experimental.prepareNavigation`). Check the
   package's peer range against them. When the package is absent, add a
   compatible version only for implementation work.
2. Trace each target link through aliases, export barrels, and shared packages
   to its rendered anchor and handlers. Find existing Fast Link components,
   regions, hooks, and policies, and reuse one that fits this application
   before adding another.
3. Establish from code each link's click guards, per-link options, base path,
   and router ownership. Same origin does not establish router ownership.

Done when every target link has a known anchor, handlers, and router owner, or
is marked uncertain. Uncertain links stay native.

Then read the reference for the target before choosing imports, changing
code, or reviewing an integration:

- Next.js App Router: [Next.js integration](references/next.md).
- Plain DOM, React without Next, or another framework's adapter, including
  migration from `createFastLink` or React `useFastLink` (removed in 0.1.0):
  [Core and React adapters](references/adapters.md).
- Same-origin links that can leave this application, or an adapter that
  chooses between router and document navigation:
  [Routing decisions](references/routing.md).

## Choose a mode for each link

Decide by what the link does first:

- `native`: links that submit, purchase, delete, or sign out; links that open
  UI, download files, or need URL dragging; links you cannot classify.
- Click guards (`onClick` validation, confirmations): a release region accepts
  during click capture, before the link's `onClick`. A managed `FastLink` in
  release mode runs `onClick`, Next Link's checks, and `onNavigate` first. An
  immediate `FastLink` runs only `onNavigate`, on press, and an immediate
  region has no press guard. Give a guarded link a managed release-mode
  `FastLink` or `data-no-fast-link` on its anchor. Move a guard to press only
  when the user agrees the timing fits.

Then by how the destination loads:

- Route already prefetched or cached, such as a static page behind a default
  Next Link: immediate saves the press; release saves almost nothing.
- Route that still needs a network request (dynamic, `prefetch={false}`):
  release saves about as much as immediate.
- With `@fast-link/next`, release mode prepares only on a router with
  `experimental_prepare` (Next `16.5.0-canary.42` or a later 16.5.0
  prerelease) and `experimental: { prepareNavigation: true }`. Without both,
  release mode is no faster than Next Link. Report the gap; change the Next
  version or flag only with the user's agreement.

Whenever you recommend or keep immediate mode, including by omitting `mode`,
state that releasing away cannot cancel it, which fails
[WCAG 2.5.2 Pointer Cancellation](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html);
sites that need Level A or AA use `release` or `native`. Give the same answer
to direct accessibility questions, and raise it only in these two cases.

Measure the target application before claiming a speed-up there.

## Select the interface

| Interface                    | Choose it for                                                               |
| ---------------------------- | --------------------------------------------------------------------------- |
| Next `FastLink`              | A link with its own Next Link options or a click guard                      |
| Next `FastLinkRegion`        | A group of ordinary links sharing one mode and navigation policy            |
| Next `useFastLink`           | An existing renderer that must own the anchor and cannot use the components |
| Core `createLinkInteraction` | Plain DOM or a custom framework adapter                                     |
| React `useLinkInteraction`   | React lifecycle for a custom adapter                                        |

Add a navigation policy only for a demonstrated routing requirement.

## Preserve input and event behavior

- Touch, pen, keyboard, modified and non-primary clicks, downloads, external
  URLs, non-`_self` targets, hash-only links, nested controls, and non-link
  roles stay on their normal path. For a case not listed here, the core
  README's eligibility rules have the exact checks.
- Release mode navigates only on the accepted click; the adapter prevents that
  click after accepting it.
- After immediate navigation, the follow-up click is default-prevented but
  still propagates, even when the press guard canceled or threw. It may never
  arrive: a drag away navigates without a click, and navigation can unmount
  the link first. Required work cannot depend on that click.
- A managed link owns its interaction before containing regions, including in
  native mode, and uses immediate when it has no `mode`, even inside a release
  or native region. An ordinary link uses its closest region's mode and
  policy: a native inner region blocks outer acceleration, and an accelerated
  inner region works inside a native one.
- `data-no-fast-link` goes on the anchor or the descendant where a press
  starts; an ancestor of the anchor does not opt it out. `mode="native"` turns
  off a region for the ordinary links it owns.
- Place a region inside the portal or shadow DOM subtree it controls. Each
  iframe initializes its own Fast Link; see [iframes](references/adapters.md#iframes).
- Use the package's controller or hook for eligibility, event ownership, and
  cleanup, and leave native activation to the browser and framework.

## Implement or review, then verify

Before implementing, state each link's import path, interface, mode, routing
authority, and opt-outs, with the source evidence for each. Preserve existing
rendering, semantics, refs, routing options, and unrelated handlers. For a
review, report each defect with its location and behavioral impact, and change
code only within the requested scope.

Run the consumer's existing typecheck, build, and browser checks, taken from
its package scripts. Verify in a browser:

- Release mode: press and hold an eligible link; the URL stays until release.
  Release; one navigation follows. Press, move away, and release; nothing
  navigates.
- Immediate mode: navigation starts before release. Release; no second
  navigation follows.
- Keyboard and modified activation keep their normal behavior, including
  client routing where it existed.
- Guards, opt-outs, and native managed links stay effective inside regions.
- History, scroll, base paths, and cross-application routing match the
  application's requirements where present.
- Custom refs and controllers survive option changes and clean up when the
  root changes or unmounts.

Mocked router tests alone do not establish production routing. Done when the
report lists the changed scope, each check run with its result, and the
browser and router behavior left untested.
