# Changelog

## 0.1.1

### Documentation

- Update the bundled skill: release mode is about as fast as immediate mode on
  static routes that still need a request at press time, such as one whose
  prefetch is in flight, never ran, expired, or was partial.
- Explain in "Which mode to use" when release mode is faster than Next Link on
  a static route, and that only immediate mode is faster on a route that's
  already prefetched or cached.

## 0.1.0

### Breaking changes

- Replace the `enabled` prop with `mode`:
  - `enabled={false}` becomes `mode="native"`.
  - `enabled={isFast}` becomes `mode={isFast ? 'immediate' : 'native'}`.
- Remove `as` and `legacyBehavior` on `FastLink`. Render the link with plain
  `next/link`, and add `data-no-fast-link` when it sits inside a region.
- Remove optional `href` on `useFastLink`. Always pass `href`.
- Remove non-anchor roots and the element type parameter on
  `UseFastLinkOptions`. Attach the returned `ref` to the renderer's anchor.
  `forwardedRef` and `onClickCapture` are typed for `HTMLAnchorElement`.
- An ordinary link uses its closest region's mode and policy, including a
  native region or a DOM `createLinkInteraction` region. Managed links keep
  their own mode inside every region.

### Additions and updates

- Add `mode` to `FastLink`, `FastLinkRegion`, and `useFastLink`, and export
  `LinkMode`:
  - `immediate`, the default, navigates on press, as earlier versions did.
  - Opt-in `release` prepares right after press and navigates on an accepted
    click.
  - `native` leaves navigation to Next Link.
- Release mode:
  - Prepares through Next's experimental `router.experimental_prepare` when
    it's available and the current policy selects router navigation.
  - Without it, or if preparation fails, release mode routes at the accepted
    click. A failed navigation is never retried.
  - `FastLink` navigates after the caller's `onClick`, Next Link's checks, and
    the caller's `onNavigate`.
  - Regions and the custom hook accept during click capture, after their
    supplied guards. Later child click handlers cannot veto the navigation.
  - Policies must be pure and repeatable: release mode can call them after
    press and again on click.
- Widen the Next peer range to `>=16 <17 || >=16.5.0-canary.42 <16.5.0`:
  - This adds Next `16.5.0-canary.42` and every later 16.5.0 prerelease.
  - Release mode prepares on those prereleases and on Next `16.5.0` or later,
    with `experimental: { prepareNavigation: true }` in `next.config`.
- Receive `FastLink` refs through React 19's `ref` prop.
- Update the core and React dependencies to `^0.1.0`.

## 0.0.2

- Bundle the canonical Fast Link agent skill, references, and agent metadata at
  `skills/fast-link/` in the npm package.
- Update the core and React dependencies to `^0.0.2`.

## 0.0.1

- Initial public release of `FastLink`, `FastLinkRegion`, and `useFastLink` for
  Next.js App Router navigation, with per-link routing options and
  application-owned navigation policies.
