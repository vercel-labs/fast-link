# Changelog

## 0.1.0

- Add `mode` to `FastLink`, `FastLinkRegion`, and `useFastLink`, and export
  `LinkMode`. `immediate`, the default, navigates on press, as earlier versions
  did. Opt-in `release` prepares right after press and navigates on an accepted
  click. `native` leaves navigation to Next Link.
- Replace the `enabled` prop with `mode`. Migrate `enabled={false}` to
  `mode="native"`, and `enabled={isFast}` to
  `mode={isFast ? 'immediate' : 'native'}`.
- In immediate mode, the supplied `onNavigate` runs before policy and
  navigation. The follow-up click stays prevented even when `onNavigate`
  cancels or throws.
- In release mode, `FastLink` navigates after the caller's `onClick`, Next
  Link's checks, and the caller's `onNavigate`. Regions and the custom hook
  accept during click capture, after their supplied guards; later child click
  handlers cannot veto the navigation.
- An ordinary link uses its closest region's mode and policy, including a
  native region or a DOM `createLinkInteraction` region. Managed links keep
  their own mode inside every region.
- Release mode prepares through Next's experimental
  `router.experimental_prepare` when it's available and the current policy
  selects router navigation. Without it, or if preparation fails, release mode
  routes at the accepted click. A failed navigation is never retried.
- Policies must be pure and repeatable: release mode can call them after press
  and again on click.
- Receive `FastLink` refs through React 19's `ref` prop.
- Remove these props and options, with their replacements:
  - `as` and `legacyBehavior` on `FastLink`: render the link with plain
    `next/link`, and add `data-no-fast-link` when it sits inside a region.
  - Optional `href` on `useFastLink`: always pass `href`.
  - Non-anchor roots and the element type parameter on `UseFastLinkOptions`:
    attach the returned `ref` to the renderer's anchor. `forwardedRef` and
    `onClickCapture` are typed for `HTMLAnchorElement`.
- Widen the Next peer range to `>=16 <17 || >=16.5.0-canary.42 <16.5.0`, which
  adds Next `16.5.0-canary.42` and every later 16.5.0 prerelease. Release mode
  prepares only on those prereleases, with
  `experimental: { prepareNavigation: true }` in `next.config`.
- Update the core and React dependencies to `^0.1.0`.

## 0.0.2

- Bundle the canonical Fast Link agent skill, references, and agent metadata at
  `skills/fast-link/` in the npm package.
- Update the core and React dependencies to `^0.0.2`.

## 0.0.1

- Initial public release of `FastLink`, `FastLinkRegion`, and `useFastLink` for
  Next.js App Router navigation, with per-link routing options and
  application-owned navigation policies.
