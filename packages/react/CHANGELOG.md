# Changelog

## 0.1.1

### Documentation

- Update the bundled skill: release mode is about as fast as immediate mode on
  static routes that still need a request at press time, such as one whose
  prefetch is in flight, never ran, expired, or was partial.

## 0.1.0

### Breaking changes

- Remove `useFastLink`. Migrate to
  `useLinkInteraction({ mode: 'immediate', navigate, forwardedRef })`:
  - Attach `binding.ref` and pass `binding.suppressClick` as `onClickCapture`.
  - Call your own capture handler after `suppressClick` instead of passing it
    to the hook.
  - `navigate` is required; there is no document default.
  - `onFastNavigate` is removed. Observe inside `navigate`.
  - `enabled: false` becomes `mode: 'native'`.

### Additions and updates

- Add `useLinkInteraction` and `LinkInteractionBinding` to bind a core link
  interaction controller in `immediate`, `release`, or `native` mode.
- Changing the mode keeps the element, the controller, and any follow-up click
  suppression.
- `suppressClick` also prevents the React event.
- While its ref is detached, the hook leaves presses native.
- Replacing the element or unmounting destroys the controller.
- Update the core dependency to `^0.1.0`.

## 0.0.2

- Bundle the canonical Fast Link agent skill, references, and agent metadata at
  `skills/fast-link/` in the npm package.
- Update the core dependency to `^0.0.2`.

## 0.0.1

- Initial public release of React bindings for Fast Link controllers, with
  composed refs, committed option updates, and cleanup on root replacement or
  unmount.
