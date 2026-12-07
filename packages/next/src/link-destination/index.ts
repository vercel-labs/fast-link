import type Link from 'next/link';
import type { ComponentPropsWithoutRef } from 'react';

/**
 * Returns the authored path so the router applies `basePath` once. An object
 * `href` keeps its `pathname` with the rendered search and hash, or uses the
 * resolved URL when it sets `protocol` or `host`.
 */
export function getLinkDestination(
  href: ComponentPropsWithoutRef<typeof Link>['href'],
  resolvedUrl: URL,
): string {
  if (typeof href === 'string') return href;
  if (href.protocol || href.host) return resolvedUrl.href;
  return (href.pathname ?? '') + resolvedUrl.search + resolvedUrl.hash;
}
