# Changelog

## 0.1.1

### Documentation

- Update the bundled skill: release mode is about as fast as immediate mode on
  static routes that still need a request at press time, such as one whose
  prefetch is in flight, never ran, expired, or was partial.

## 0.1.0

### Breaking changes

- Remove `createFastLink` and its `FastLinkController` and `FastLinkOptions`
  types. Migrate to `createLinkInteraction(root, { mode: 'immediate', navigate })`,
  which also navigates on press:
  - `navigate` is required. For the earlier document default, pass
    `({ url, anchor }) => anchor.ownerDocument.defaultView?.location.assign(url.href)`.
  - `onFastNavigate` is removed. Observe inside `navigate`, for example
    `navigate: (intent) => { try { observe(intent); } finally { route(intent); } }`,
    so navigation still runs if observation throws.
  - Use `beforeNavigate` only to cancel. Navigation does not run when it
    returns `false` or throws.
  - Replace `enabled: false` with `{ mode: 'native' }`, at creation or in
    `update()`.
  - `suppressClick` now returns whether it suppressed the click.
- Nested regions now use the closest region for ordinary links instead of the
  outermost one.

### Additions

- Add `createLinkInteraction` and `LinkMode`:
  - One controller per root handles eligible mouse input in an explicit
    `immediate`, `release`, or `native` mode.
  - The controller keeps its identity across mode changes.
  - Native mode needs no callbacks.
  - An optional `isActive` argument leaves presses native and rejects
    activation while it returns `false`.
- Immediate mode arms follow-up click suppression before its `beforeNavigate`
  guard. Suppression survives mode, option, and `href` changes.
- Release mode prepares right after an eligible mouse press and returns a
  once-only candidate for the matching click:
  - Adapters accept the candidate, prevent the click, and navigate.
  - Releasing away, dragging, new input, a mode change, and destruction discard
    the gesture.
- Add `validateFastNavigationDecision` to check a policy result without
  navigating or observing.

## 0.0.2

- Bundle the canonical Fast Link agent skill, references, and agent metadata at
  `skills/fast-link/` in the npm package.

## 0.0.1

- Initial public release of the framework-independent controller for early
  same-origin mouse navigation, with shared eligibility checks, follow-up click
  suppression, and explicit cleanup.
