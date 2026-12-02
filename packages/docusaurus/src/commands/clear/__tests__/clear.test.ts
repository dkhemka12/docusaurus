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
import {clear} from '../clear';
import {tryAcquirePersistentCacheLock} from '../../start/persistentCacheLock';

async function createTmpDir() {
  return nodeFs.mkdtempDisposable(
    path.join(await nodeFs.realpath(tmpdir()), 'docusaurus-clear-cache-'),
  );
}

describe('clear persistent cache coordination', () => {
  it('does not remove an active server cache', async () => {
    await using site = await createTmpDir();
    const cacheDir = path.join(site.path, 'node_modules', '.cache');
    const cacheEntry = path.join(cacheDir, 'rspack-cache');
    const buildEntry = path.join(site.path, 'build', 'asset.js');
    await nodeFs.mkdir(cacheDir, {recursive: true});
    await nodeFs.writeFile(cacheEntry, 'cache');
    await nodeFs.mkdir(path.dirname(buildEntry), {recursive: true});
    await nodeFs.writeFile(buildEntry, 'build');

    const lock = await tryAcquirePersistentCacheLock(site.path);
    expect(lock.type).toBe('acquired');
    if (lock.type !== 'acquired') {
      throw new Error('Expected to acquire the persistent cache lock.');
    }

    await clear(site.path);
    await expect(nodeFs.readFile(cacheEntry, 'utf8')).resolves.toBe('cache');
    await expect(nodeFs.readFile(buildEntry, 'utf8')).resolves.toBe('build');

    await lock.release();
    await clear(site.path);
    await expect(nodeFs.access(cacheEntry)).rejects.toMatchObject({
      code: 'ENOENT',
    });
    await expect(nodeFs.access(buildEntry)).rejects.toMatchObject({
      code: 'ENOENT',
    });
  });
});
