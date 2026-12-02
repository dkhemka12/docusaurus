/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import logger, {PerfLogger} from '@docusaurus/logger';
import openBrowser from '../utils/openBrowser/openBrowser';
import {setupSiteFileWatchers} from './watcher';
import {createWebpackDevServer} from './webpack';
import {createReloadableSite} from './utils';
import {
  tryAcquirePersistentCacheLock,
  warnPersistentCacheLockFailure,
} from './persistentCacheLock';
import type {LoadContextParams} from '../../server/site';
import type {HostPortOptions} from '../../server/getHostPort';

export type StartCLIOptions = HostPortOptions &
  Pick<LoadContextParams, 'locale' | 'config'> & {
    hotOnly?: boolean;
    open?: boolean;
    poll?: boolean | number;
    minify?: boolean;
    https?: true;
    sslCert?: string;
    sslKey?: string;
  };

async function doStart(
  siteDirParam: string = '.',
  cliOptions: Partial<StartCLIOptions> = {},
): Promise<void> {
  logger.info('Starting the development server...');
  // Temporary workaround to unlock the ability to translate the site config
  // We'll remove it if a better official API can be designed
  // See https://github.com/meta/docusaurus/issues/4542
  process.env.DOCUSAURUS_CURRENT_LOCALE = cliOptions.locale;

  const reloadableSite = await createReloadableSite({siteDirParam, cliOptions});
  const {props} = reloadableSite.get();
  const shouldLockPersistentCache =
    props.currentBundler.name === 'rspack' &&
    !process.env.DOCUSAURUS_NO_PERSISTENT_CACHE;
  const cacheLockResult = shouldLockPersistentCache
    ? await tryAcquirePersistentCacheLock(props.siteDir)
    : undefined;
  if (cacheLockResult && cacheLockResult.type !== 'acquired') {
    warnPersistentCacheLockFailure(cacheLockResult, 'start');
  }
  const releasePersistentCacheLock =
    cacheLockResult?.type === 'acquired' ? cacheLockResult.release : undefined;
  const disablePersistentCache =
    shouldLockPersistentCache && !releasePersistentCacheLock;

  let devServer: Awaited<ReturnType<typeof createWebpackDevServer>> | undefined;
  try {
    setupSiteFileWatchers({props, cliOptions}, ({plugin}) => {
      if (plugin) {
        reloadableSite.reloadPlugin(plugin);
      } else {
        reloadableSite.reload();
      }
    });

    const runningDevServer = await createWebpackDevServer({
      props,
      cliOptions,
      openUrlContext: reloadableSite.openUrlContext,
      disablePersistentCache,
    });
    devServer = runningDevServer;

    if (releasePersistentCacheLock) {
      let shutdownPromise: Promise<void> | undefined;
      const shutdown = () => {
        shutdownPromise ??= (async () => {
          await runningDevServer.stop();
          await releasePersistentCacheLock();
        })();
        void shutdownPromise.then(
          () => process.exit(),
          (error) => {
            logger.error`Failed to stop the development server cleanly. error=${String(error)}`;
            process.exitCode = 1;
            process.exit();
          },
        );
      };

      ['SIGINT', 'SIGTERM'].forEach((sig) => {
        process.on(sig, shutdown);
      });
    } else {
      ['SIGINT', 'SIGTERM'].forEach((sig) => {
        process.on(sig, () => {
          runningDevServer.stop();
          process.exit();
        });
      });
    }

    await runningDevServer.start();
  } catch (error) {
    if (devServer) {
      try {
        await devServer.stop();
      } catch (stopError) {
        logger.error`Failed to stop the development server after startup error. error=${String(stopError)}`;
        process.exitCode = 1;
        process.exit();
      }
    }
    await releasePersistentCacheLock?.();
    throw error;
  }

  if (cliOptions.open) {
    await openBrowser(reloadableSite.getOpenUrl());
  }
}

export async function start(
  siteDirParam: string = '.',
  cliOptions: Partial<StartCLIOptions> = {},
): Promise<void> {
  return PerfLogger.async('CLI start', () => doStart(siteDirParam, cliOptions));
}
