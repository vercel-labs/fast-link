# Fast Link agent instructions

Fast Link is a pnpm and Turborepo monorepo with three public packages.
Use [`GLOSSARY.md`](GLOSSARY.md) for project terms. Before changing package
boundaries, a navigation mode, navigation policy, Next routing, link ownership,
or root activity, open its decision from the [ADR index](docs/adr/README.md).
A change to the coordination registry needs the mixed-version tests in
[ADR 0005](docs/adr/0005-coordinate-link-ownership.md#change-the-registry).

When adding, changing, running, or interpreting benchmarks, read `docs/benchmarks.md`.

For writing, changing, or reviewing tests, and for test audits or cleanup, use
[the testing skill](.agents/skills/testing/SKILL.md).
When adding tests or changing test/CI configuration, follow
[Write tests](./CONTRIBUTING.md#write-tests).

- `packages/core` owns all eligibility, event ordering, click suppression, and
  cleanup behavior. It must not import React or Next.js.
- `packages/react` owns React ref lifecycle for core controllers. It depends
  on core and must not import Next.js.
- `packages/next` owns App Router Link and region navigation. It depends on
  core and the React package, and must not duplicate core eligibility or
  import private Next.js modules.

When changing a public contract or a decision recorded in `docs/adr/`, review
affected package and root READMEs, the ADR (edit it in place), and
`skills/fast-link/` references against the source, and update stale guidance.

## Framework support

- React adapters support React `>=19 <20`.
- The Next.js adapter supports Next.js `>=16 <17` and `16.5.0-canary.42` or a
  later 16.5.0 prerelease (`>=16.5.0-canary.42 <16.5.0`).
- When adding support for a new major, update the peer ranges and
  compatibility checks together. CI covers the minimum supported versions and
  the pinned fixture.
- Keep the production fixture on a pinned Next.js version within
  `packages/next`'s peer range.
- npm admits a prerelease only when the range names a prerelease of the same
  `major.minor.patch`, so a 16.6.0 canary fails the peer check.

When changing the pinned Next version:

1. Pin `next` exactly in `fixtures/next-16/package.json` and the
   `packages/next` dev dependencies, within the peer range, then run
   `pnpm install`.
2. Once Next's canary line moves past 16.5.0, update or drop the canary clause
   of the `packages/next` peer range.
3. Update "Preparation is experimental and tested with Next ..." in
   `packages/next/README.md`.
4. Run `pnpm probe:soft-navigation --output FILE` with local Chrome; see the
   [soft-navigation probe](.agents/skills/testing/SKILL.md#soft-navigation-probe).
   Update
   [soft-navigation reporting in Chrome](packages/next/README.md#soft-navigation-reporting-in-chrome),
   including its tested Next version, when the result or versions change.

## Script organization

When adding or moving a script, place it in the existing group that owns its
responsibility. Keep related helpers, tests, and fixtures with that group.
Create a new group when a distinct responsibility has multiple related files.
A single script unrelated to existing groups may stay directly under `scripts/`.

## Runtime contracts

- `FastLinkIntent.href` is the authored attribute, `url` is the resolved
  same-origin destination, and `anchor` is the source element. Each framework
  adapter handles router-specific history, scroll, state, and transitions.
- Core controllers copy options. Adapters change configuration through
  `controller.update()`, which replaces every option without clearing a pending
  follow-up pointer click.
- `createLinkInteraction` requires an explicit mode: `release`, `immediate`, or
  `native`; see [ADR 0002](docs/adr/0002-navigation-modes.md). Mode changes
  keep the controller and any follow-up click suppression. Its regions register
  at creation, and an ordinary link belongs to its closest region; managed
  links keep priority over every region. See
  [ADR 0005](docs/adr/0005-coordinate-link-ownership.md).
- Next applies the `immediate` default once, binds every entry point through
  `useLinkInteraction`, and constructs only the selected mode's callbacks.
  `FastLink` accepts a release click in Next Link's `onNavigate`; regions and
  `useFastLink` accept during click capture. Preparation and navigation share
  one routing owner in `packages/next/src/navigation`.
- `createFastLink` and React `useFastLink` were removed in 0.1.0. Do not
  restore them, `as`, `legacyBehavior`, or optional-href and non-anchor custom
  hooks.
- Core accepts only primary mouse pointerdown. Touch and pen remain native;
  [ADR 0002](docs/adr/0002-navigation-modes.md) explains why.
- Core prevents only the pointer-generated click that follows a press accepted
  in immediate mode, including one whose guard cancels or throws. In release
  mode, the adapter prevents the click after accepting it; capture adapters
  also prevent it when their `onNavigate` guard cancels or throws. Keyboard
  clicks remain native, and prevented clicks continue to propagate.
- Core marks accepted presses so nested roots and separately bundled core
  copies navigate once. Preserve both the symbol marker and shared `WeakSet` fallback.

## Verification

Run commands from the repository root. Before considering a change complete,
run `pnpm validate`. For every changed public package, build on Node.js 24 and
inspect its packed tarball:

```sh
pnpm build
node scripts/packaging/prepare-package-artifacts.mjs <directory> <full-commit-sha>
node scripts/packaging/test-packed-consumers.mjs <directory> <full-commit-sha>
```

Use the full commit SHA as `gitHead`. Preparation inspects package contents and
writes archive identities and SHA-256 digests to `release-artifacts.json`.
Run the consumer command under each supported Node.js version against that same
archive directory.

Check the [packed-consumers CI job](.github/workflows/ci.yml) when changing
exports, dependencies, shipped files, or Node.js requirements. It installs
`pnpm pack` archives in a fresh app to catch missing files and dependency
problems that workspace links can hide.

All commits must be signed.

After the initial release, changes to package source, build configuration,
shipped package files, or published manifest fields require a version bump and
a changelog entry at the top for each affected package. Test-only and
repository-only changes do not require a package release.

Release workflows use npm Trusted Publishing. Keep `id-token: write` scoped to
the publish job, pin GitHub Actions to full commit SHAs, and never add an npm
write token.
Only directories listed in `scripts/publishable-packages.json` can publish
through the release workflow.

## CI

- `scripts/ci/select-ci-paths.sh` selects lighter PR checks only for non-empty diffs
  where every path is root `*.md` or `docs/**/*.md`.
- `skills/fast-link/**` ships in every public package and runs full CI.
- Lightweight PRs run formatting and package release intent. They skip
  boundaries, lint, builds, types, tests, size, packing, browser, and packed
  consumers.
- Other diffs run full CI. Path-detection failure fails validation. Local
  `pnpm validate` always runs the full checks.
- Change allowed paths in the script and `scripts/ci/select-ci-paths.spec.mjs`.
  Change selected checks in `.github/workflows/ci.yml`. After either change,
  run `pnpm validate` and inspect the PR's GitHub Actions results.
