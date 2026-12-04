# Architecture decisions

These decisions explain Fast Link's current architecture and its trade-offs.
Each ADR records the current decision. When a change alters a decision, update
its ADR in the same change.

Package READMEs ([core](../../packages/core/README.md), [React](../../packages/react/README.md), [Next.js](../../packages/next/README.md)) document the complete caller contracts.

| Decision                                                                                                    | Read before changing                                                                                                          |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [0001: Separate DOM behavior, React lifecycle, and Next routing](./0001-separate-dom-react-and-next.md)     | Which package owns a behavior, package dependencies, or a new framework adapter.                                              |
| [0002: Choose a navigation mode per root](./0002-navigation-modes.md)                                       | A mode's timing or guards, release-mode preparation, follow-up click suppression, mode switching, or the `immediate` default. |
| [0003: Let applications choose router or document navigation](./0003-let-applications-choose-navigation.md) | Navigation policy, router or document decisions, or navigation error ordering.                                                |
| [0004: Use public Next Link and App Router interfaces](./0004-use-public-next-routing-interfaces.md)        | How the Next adapter calls Next Link or the App Router, region `basePath`, or pending state.                                  |
| [0005: Coordinate link ownership across roots and copies](./0005-coordinate-link-ownership.md)              | Nested roots, which root owns a link, event deduplication, or the coordination registry.                                      |
| [0006: Enforce root activity in core](./0006-enforce-root-activity-in-core.md)                              | Root attachment, `isActive`, or presses on a detached root.                                                                   |
