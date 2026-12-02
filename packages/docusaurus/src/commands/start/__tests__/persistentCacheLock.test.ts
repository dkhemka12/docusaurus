/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import nodeFs from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {tryAcquirePersistentCacheLock} from '../persistentCacheLock';

async function createTmpDir() {
  return nodeFs.mkdtempDisposable(
    path.join(await nodeFs.realpath(tmpdir()), 'docusaurus-start-lock-'),
  );
}

describe('persistent cache lock', () => {
  it('allows only one active owner per site', async () => {
    await using site = await createTmpDir();

    const owner = await tryAcquirePersistentCacheLock(site.path);
    expect(owner.type).toBe('acquired');
    if (owner.type !== 'acquired') {
      throw new Error('Expected to acquire the persistent cache lock.');
    }

    const contender = await tryAcquirePersistentCacheLock(site.path);
    expect(contender).toEqual({type: 'already-held'});

    await owner.release();

    const nextOwner = await tryAcquirePersistentCacheLock(site.path);
    expect(nextOwner.type).toBe('acquired');
    if (nextOwner.type !== 'acquired') {
      throw new Error('Expected to reacquire the persistent cache lock.');
    }
    await nextOwner.release();
  });

  it('recovers a stale lock', async () => {
    await using site = await createTmpDir();
    const lockPath = path.join(site.path, '.docusaurus-start.lock');
    await nodeFs.mkdir(lockPath);
    const staleTime = new Date(Date.now() - 180_000);
    await nodeFs.utimes(lockPath, staleTime, staleTime);

    const result = await tryAcquirePersistentCacheLock(site.path);
    expect(result.type).toBe('acquired');
    if (result.type !== 'acquired') {
      throw new Error('Expected to replace a stale persistent cache lock.');
    }
    await result.release();
  });
});
