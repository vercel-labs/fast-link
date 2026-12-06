# Contributing to Fast Link

Use the Node.js and pnpm versions in [`package.json`](./package.json).
Run commands from the repository root.

## Get started

```sh
pnpm install
```

Browser suites need Playwright's browsers:

```sh
pnpm exec playwright install chromium firefox webkit
```

## Before you open a pull request

- All commits must be signed.
- Run `pnpm validate`. It runs every local check, including builds, types,
  tests, and browser suites.
- Run `pnpm format:fix` and `pnpm lint:fix` to fix formatting and lint
  findings.
- CI runs the checks required for each pull request.
- If a pull request changes what a package ships (its non-test `src/` files,
  build configuration, `files` entries such as `README.md` and `CHANGELOG.md`,
  published manifest fields, publish scripts, or `skills/fast-link/`), CI
  requires a higher package version and notes for that version at the top of
  the package's `CHANGELOG.md`.

## Package boundaries

| Package            | Owns                                                    | Workspace dependencies |
| ------------------ | ------------------------------------------------------- | ---------------------- |
| `@fast-link/core`  | Eligibility, event ordering, click suppression, cleanup | None                   |
| `@fast-link/react` | React ref lifecycle for core controllers                | Core                   |
| `@fast-link/next`  | App Router Link, region navigation, routing decisions   | Core and React         |

- Core must not import React or Next.js.
- The React package must not import Next.js.
- Keep eligibility rules in core.

See [GLOSSARY.md](./GLOSSARY.md) for project terms and [docs/adr](./docs/adr/)
for architecture decisions.

## Write tests

Test behavior in the package that owns it. Extend existing tests and fixtures
where possible. Add coverage at another layer only for a distinct integration
failure.

| Test               | Location                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------- |
| Package specs      | `*.test.ts` or `*.test.tsx` next to the code under test                                           |
| Root tooling specs | `scripts/**/*.spec.mjs`                                                                           |
| Core browser tests | `scripts/browser/core.pw.mjs`                                                                     |
| Next.js app tests  | `fixtures/next-16`, with `scripts/browser/next.pw.mjs` or `scripts/browser/next-contracts.pw.mjs` |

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

- Run `pnpm test:browser` for core browser tests.
- Run `pnpm test:fixtures` for the Next.js fixture.
- Both commands build their prerequisites.
- Failed browser runs save screenshots and traces under `test-results/`.
