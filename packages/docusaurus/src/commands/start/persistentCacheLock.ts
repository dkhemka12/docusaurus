/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import path from 'node:path';
import {lock} from 'proper-lockfile';
import {realpath} from '@docusaurus/fs';
import logger from '@docusaurus/logger';

const LOCK_PATH = '.docusaurus-start.lock';

export type PersistentCacheLockResult =
  | {type: 'acquired'; release: () => Promise<void>}
  | {type: 'already-held'}
  | {type: 'error'; error: unknown};

function isLockHeldError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ELOCKED';
}

export async function tryAcquirePersistentCacheLock(
  siteDir: string,
): Promise<PersistentCacheLockResult> {
  try {
    const canonicalSiteDir = await realpath(siteDir);
    const release = await lock(canonicalSiteDir, {
      lockfilePath: path.join(canonicalSiteDir, LOCK_PATH),
      stale: 120_000,
      update: 30_000,
      retries: 0,
    });
    return {type: 'acquired', release};
  } catch (error) {
    if (isLockHeldError(error)) {
      return {type: 'already-held'};
    }
    return {type: 'error', error};
  }
}

export function warnPersistentCacheLockFailure(
  result: Exclude<PersistentCacheLockResult, {type: 'acquired'}>,
  action: 'start' | 'clear',
): void {
  const reason =
    result.type === 'already-held'
      ? 'Another Docusaurus development server is using the cache lock.'
      : `Could not acquire the cache lock: ${String(result.error)}`;
  if (action === 'start') {
    logger.warn`${reason} This server will use the in-memory cache instead.`;
  } else {
    logger.warn`${reason} The clear operation will be skipped.`;
  }
}
