# Framework support

Read before changing a framework peer range or the pinned Next.js version.
Run commands from the repository root.

## Peer ranges

- The supported React and Next.js versions are the `peerDependencies` in
  [`packages/next/package.json`](../packages/next/package.json) and
  [`packages/react/package.json`](../packages/react/package.json).
- When adding support for a new major, update the peer ranges and
  compatibility checks together. CI covers the minimum supported versions and
  the pinned fixture.
- Keep the production fixture on a pinned Next.js version within
  `packages/next`'s peer range.
- npm admits a prerelease only when the range names a prerelease of the same
  `major.minor.patch`, so a 16.6.0 canary fails the peer check.

## Change the pinned Next.js version

1. Pin `next` exactly in `fixtures/next-16/package.json` and the
   `packages/next` dev dependencies, within the peer range, then run
   `pnpm install`.
2. Once Next's canary line moves past 16.5.0, update or drop the canary clause
   of the `packages/next` peer range. As of 0.1.0, the canary clause is kept on
   purpose: stable Next 16.5.0 and later satisfy `>=16 <17`, and 16.6.0
   canaries get a peer warning.
3. Update "Preparation is experimental and tested with Next ..." in
   `packages/next/README.md`.
4. Run `pnpm probe:soft-navigation --output FILE` with local Chrome; see the
   [soft-navigation probe](../.agents/skills/testing/SKILL.md#soft-navigation-probe).
   Update
   [soft-navigation reporting in Chrome](../packages/next/README.md#soft-navigation-reporting-in-chrome),
   including its tested Next version, when the result or versions change.
