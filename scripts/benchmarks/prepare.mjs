/* oxlint-disable no-await-in-loop -- Build revisions sequentially without contention. */
import { cp, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { runCommand } from './process.mjs';

const CURRENT_CORE_EXPORT = 'createLinkInteraction';

/** Rejects a base revision whose core does not export the current API. */
export function assertCurrentCoreApi(coreIndexSource) {
  if (new RegExp(`\\b${CURRENT_CORE_EXPORT}\\b`).test(coreIndexSource)) return;
  throw new Error(
    `Base revision does not export ${CURRENT_CORE_EXPORT} from @fast-link/core; benchmark:compare supports only revisions with the current API`,
  );
}

/**
 * Copies the head workload into the disposable base checkout, then builds
 * both.
 * Keeps each revision's package source and external dependency versions intact.
 */
export async function prepareCheckouts(base, head) {
  if (base !== head) {
    assertCurrentCoreApi(
      await readFile(resolve(base, 'packages/core/src/index.ts'), 'utf8'),
    );
    await cp(
      resolve(head, 'fixtures/next-16/app/benchmark'),
      resolve(base, 'fixtures/next-16/app/benchmark'),
      { recursive: true, force: true },
    );
  }

  for (const directory of new Set([base, head])) {
    await runCommand('pnpm', ['install', '--frozen-lockfile'], directory);
    await runCommand(
      'pnpm',
      [
        'exec',
        'turbo',
        'run',
        'build',
        '--filter=@fast-link/fixture-next-16...',
        '--force',
      ],
      directory,
    );
  }
}
