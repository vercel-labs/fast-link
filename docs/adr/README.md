# Architecture decisions

These decisions explain Fast Link's current architecture and its trade-offs.
Package READMEs document the complete caller contracts.

| Decision                                                                                 | Why it matters                                                                                                |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| [0001: Separate DOM, React, and Next](./0001-separate-dom-react-and-next.md)             | Share interaction behavior and lifecycle while keeping framework routing in adapters.                         |
| [0002: Choose a navigation mode per root](./0002-navigation-modes.md)                    | Immediate, release, or native: what each gains and gives up, and how roots switch without remounting.         |
| [0003: Let applications choose navigation](./0003-let-applications-choose-navigation.md) | Same-origin eligibility does not establish client router ownership.                                           |
| [0004: Use public Next routing interfaces](./0004-use-public-next-routing-interfaces.md) | Preserve Link behavior without depending on private Next modules.                                             |
| [0005: Coordinate link ownership](./0005-coordinate-link-ownership.md)                   | Managed links keep their own mode, ordinary links follow their closest region, and copies share one registry. |
| [0006: Enforce root activity in core](./0006-enforce-root-activity-in-core.md)           | Adapters report attachment; core checks it before claiming, preparing, or arming suppression.                 |

For usage and options, see [core](../../packages/core/README.md),
[React](../../packages/react/README.md), and [Next.js](../../packages/next/README.md).
