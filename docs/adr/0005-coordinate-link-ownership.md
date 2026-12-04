# Coordinate link ownership across roots and copies

Roots nest: a `FastLink` sits inside a `FastLinkRegion`, and regions sit inside
regions. Capture listeners on a containing root run before those of a closer
one, so listener order and event deduplication alone would let the outermost
root take every interaction. Core decides one owner per link instead:

- A managed link keeps its own mode and options over every containing region,
  including a managed native link. A region cannot turn early navigation back
  on for it.
- An ordinary link takes both its mode and its navigation policy from its
  closest region. A native inner region blocks acceleration by any containing
  region, an accelerated inner region re-enables it inside a native one, and no
  outer policy takes over when the closest region is native. Copies older than
  0.1.0 keep outside-in precedence; see [Mixed versions](#mixed-versions).

Every link interaction root registers at creation, in every mode: an anchor
root as a managed link, any other root as a region. A root owns an anchor when
the anchor is the root, or when the anchor is not a managed link and no
registered region lies between it and the root. Core checks ownership before
any preparation, policy call, or event claim, and again after an immediate
guard and before a release click is consumed. A root that loses does no work
for that interaction.

Core sets `Symbol.for('@fast-link/core/handled-event')` to `true` on each
accepted press and adds the press to a shared `WeakSet` for events that cannot
hold the property, so nested roots and separately bundled copies navigate
once. Release clicks are not marked: only one root claims each press, and every
new press discards pending preparation in its document, so at most one
candidate can match a click.

## Shared coordination registry

Bundled copies in one JavaScript realm share one registry on `globalThis`,
under `Symbol.for('@fast-link/core/coordination')`. The internal
[coordination module](../../packages/core/src/coordination/index.ts) owns its
keys, types, and initialization:

| Field                | Meaning                                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `anchorOwners`       | Live controller count for each managed link's anchor, in any mode, including disabled controllers from older versions. |
| `pendingClickOwners` | Callback that consumes an anchor's pending follow-up click.                                                            |
| `suppressedClicks`   | Click events already consumed during capture.                                                                          |
| `handledEvents`      | Accepted presses, including non-extensible events.                                                                     |
| `regionOwners`       | Live link interaction controller count for each region, in any mode.                                                   |

Controllers own registration and cleanup. Ownership counts end when the last
controller for a root is destroyed, and the weak collections keep no anchors
or events alive.

### Change the registry

The registry and the handled-event marker are internal contracts between
separately bundled copies. A registry change is complete when:

- Every copy uses the same keys and reuses the existing registry object and
  collection instances. Separate registries would lose shared ownership,
  suppression, and deduplication.
- A field addition initializes its field on an existing registry that lacks
  it, before first use, and leaves existing field names, meanings, callback
  behavior, and live ownership and suppression state unchanged.
- A field addition has mixed-version tests through public controllers, with
  the earlier and newer copies loaded in either order. Each order asserts
  anchor ownership, pending click suppression, and event deduplication,
  including for a non-extensible event. The
  [link interaction tests](../../packages/core/src/link-interaction/index.test.ts)
  stand in for an earlier copy by seeding `globalThis` with its registry shape
  before importing a new copy with `vi.resetModules()`.
- An incompatible change, such as renaming or repurposing a field, updates this
  ADR in the same change with how old and new copies coexist, including
  non-extensible events that rely on `handledEvents`.

## Mixed versions

- Copies older than 0.1.0 create the registry without `regionOwners`; a newer
  copy adds the field to that registry in place.
- Older copies don't register regions, so their regions keep outside-in
  precedence, and a native inner region doesn't block an older outer region.
- Immediate controllers in separate copies share `pendingClickOwners` and
  `suppressedClicks`, so a containing root from one copy can suppress a
  follow-up click owed to another.

Implementation: [ownership](../../packages/core/src/link-interaction/ownership.ts)
and the [coordination module](../../packages/core/src/coordination/index.ts).
The [link interaction tests](../../packages/core/src/link-interaction/index.test.ts)
and [click gesture tests](../../packages/core/src/link-interaction/click-gesture.test.ts)
cover every region mode pair across separately loaded copies, an earlier
registry, native anchors, non-extensible events, click suppression, and
ownership cleanup.
