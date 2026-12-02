# Contributing to Fast Link

Use the Node.js and pnpm versions in [`package.json`](./package.json).
Run commands from the repository root.

## Get started

```sh
pnpm install
```

All commits must be signed. CI runs the checks required for each pull request.

## Package boundaries

| Package            | Owns                                                    | Workspace dependencies |
| ------------------ | ------------------------------------------------------- | ---------------------- |
| `@fast-link/core`  | Eligibility, event ordering, click suppression, cleanup | None                   |
| `@fast-link/react` | React ref lifecycle for core controllers                | Core                   |
| `@fast-link/next`  | App Router Link, region navigation, routing decisions   | Core and React         |

Core must not import React or Next.js; the React package must not import Next.js.
Keep eligibility rules in core.

See [CONTEXT.md](./CONTEXT.md) for project terms and [docs/adr](./docs/adr/) for
architecture decisions.

## Write and run tests

Test behavior in the package that owns it. Extend existing tests and fixtures
where possible. Add coverage at another layer only for a distinct integration
failure.

### Keep tests fast

- Each new test should catch a failure the suite does not already cover.
- Wait for observable events or state. Explain fixed waits that check an action
  does not happen.
- Configure new test commands in the [Turbo task graph](./turbo.json), including
  required builds, cache inputs, and generated outputs. Keep browser checks
  uncached so they run on each validation.
- Compare repeated runs of the same command before claiming a speedup; record
  whether caches are cold or warm. Avoid strict wall-clock assertions.

### Browser suites

Run `pnpm test:browser` for core browser tests and `pnpm test:fixtures` for the
Next.js fixture. Both commands build their prerequisites. Failed browser runs
save screenshots and traces under `test-results/`.

`pnpm probe:soft-navigation --output FILE` checks whether installed Google
Chrome reports soft navigations for each Next.js entry point as it does for an
ordinary Next Link.

- It builds its prerequisites first.
- It depends on the local Chrome version, so it runs manually and is not part
  of `pnpm validate`.
- It exits non-zero unless every Next Link run and every release-mode
  `FastLink` and `FastLinkRegion` run is valid and reported as a soft
  navigation.

See [soft-navigation reporting in Chrome](packages/next/README.md#soft-navigation-reporting-in-chrome)
for the known result.

### Test package installs

Check the [packed-consumers CI job](.github/workflows/ci.yml) when changing exports,
dependencies, shipped files, or Node.js requirements. It installs `pnpm pack`
archives in a fresh app to catch missing files and dependency problems that
workspace links can hide.

### Framework support

React adapters support React `>=19 <20`; the Next.js adapter supports Next.js
`>=16 <17` and `16.5.0-canary.42` or a later 16.5.0 prerelease
(`>=16.5.0-canary.42 <16.5.0`). When
adding support for a new major, update the peer ranges and compatibility checks
together. CI covers the minimum supported versions and the pinned fixture.

npm admits a prerelease only when the range names a prerelease of the same
`major.minor.patch`, so a 16.6.0 canary fails the peer check. When changing
the pinned Next version:

- Pin `next` exactly in `fixtures/next-16/package.json` and the
  `packages/next` dev dependencies, within the peer range, then run
  `pnpm install`.
- Once Next's canary line moves past 16.5.0, update or drop the canary clause of
  the `packages/next` peer range.
- Update "Preparation is experimental and tested with Next ..." in
  `packages/next/README.md`.
- Run `pnpm probe:soft-navigation --output FILE` with local Chrome. Update
  [soft-navigation reporting in Chrome](packages/next/README.md#soft-navigation-reporting-in-chrome),
  including its tested Next version, when the result or versions change.
