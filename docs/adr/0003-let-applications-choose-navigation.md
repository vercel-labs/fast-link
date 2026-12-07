# Let applications choose router or document navigation

A same-origin URL may belong to another application that the current client
router cannot handle.

- Fast Link validates link eligibility.
- Applications classify router ownership through a synchronous navigation
  policy.
- Adapters construct router proposals, and core runs the selected decision.

## Defaults

- Core has no default decision. Each adapter supplies the router decision used
  when no policy is supplied.
- The Next adapter defaults to the current App Router.
- A supplied policy should choose document navigation for foreign or unknown
  ownership. Fast Link does not infer that ownership.

## What a policy controls

A policy selects router or document navigation synchronously. It cannot:

- Change the destination or router history method.
- Return control to the original click.

The Next adapter captures its router destination before policy runs, and core
captures the document destination. This keeps application ownership decisions
separate from destination construction.

## Sequencing and errors

Core shares sequencing and error handling across adapters:

- Policy errors and invalid decisions skip observation, attempt document
  `assign` to the captured URL, and surface the error.
- Observation receives a frozen decision before navigation. Navigation is
  still attempted if the observer throws.
- Router errors surface without document fallback, avoiding a second
  navigation after a router action may have started.
- If navigation also throws after a policy or observer error, the navigation
  error takes precedence.

## Alternative considered

Duplicating this sequence in each adapter would let callback ordering and
failure behavior differ. Sharing it in core keeps those rules consistent while
leaving framework routes and application ownership with their callers.

## Implementation and tests

- Implementation: [`runFastNavigation`](../../packages/core/src/navigation/index.ts)
  and the Next [navigation owner](../../packages/next/src/navigation/index.ts).
- The [core navigation reference](../../packages/core/README.md#share-navigation-decisions-in-an-adapter)
  documents the supported decision fields.
- The [navigation policy tests](../../packages/next/src/navigation-policy/index.test.tsx)
  check destination preservation and per-link decisions inside regions.
