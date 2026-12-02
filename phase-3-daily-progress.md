# Phase 3 Daily Progress Report

Date: 2026-11-18

Issue: [meta/docusaurus#12517](https://github.com/meta/docusaurus/issues/12517)

## Completed

- Inspected the repository root and pnpm workspace structure.
- Read the contribution guide's installation and development commands.
- Read the root package scripts and website package scripts.
- Traced the `docusaurus start` command from the CLI entry point to the development server.
- Traced the client webpack/Rspack configuration into the persistent-cache configuration.
- Identified the relevant files, functions, and responsibilities.
- Did not modify source code.

## Repository structure

- `packages/*` contains the publishable Docusaurus packages.
- `website` is the repository's own Docusaurus site and is a pnpm workspace project.
- `pnpm-workspace.yaml` includes `packages/*`, `website`, examples/templates, and selected admin projects.
- The root `package.json` provides monorepo build, test, lint, and website development scripts.
- The root package uses pnpm `12.3.4` and requires Node.js `>=26.13`.

## Relevant command scripts

### Root scripts

In the root [`package.json`](./package.json):

- `start` builds local packages, then starts the website.
- `start:website` runs `pnpm --filter website start`.
- `build:packages` runs package builds through Lerna.
- `test` runs Vitest.
- `typecheck:tests` runs TypeScript against `tsconfig.tests.json`.
- `clear:website` runs the website clear command.

### Website scripts

In [`website/package.json`](./website/package.json):

- `start` runs `docusaurus start`.
- `build` runs `docusaurus build`.
- `clear` runs `docusaurus clear` and removes website-specific generated folders.

The contribution guide instructs contributors to run `pnpm install` at the repository root and `pnpm --filter website start` for the development server.

## `docusaurus start` call trace

The verified call flow is:

1. [`packages/docusaurus/bin/docusaurus.mjs`](./packages/docusaurus/bin/docusaurus.mjs) initializes development environment variables, loads the built CLI, and calls `runCLI(process.argv)`.
2. [`packages/docusaurus/src/commands/cli.ts`](./packages/docusaurus/src/commands/cli.ts) imports `start` from `./start/start` and registers the `start` Commander command.
3. [`packages/docusaurus/src/commands/start/start.ts`](./packages/docusaurus/src/commands/start/start.ts) runs `doStart()`.
4. `doStart()` calls [`createReloadableSite`](./packages/docusaurus/src/commands/start/utils.ts) to resolve the site, configuration, locale, host, port, and reload behavior.
5. `doStart()` installs site file watchers through [`setupSiteFileWatchers`](./packages/docusaurus/src/commands/start/watcher.ts).
6. `doStart()` calls [`createWebpackDevServer`](./packages/docusaurus/src/commands/start/webpack.ts).
7. `createWebpackDevServer()` calls `createStartClientConfig()`, creates a compiler through `props.currentBundler.instance(config)`, and wraps it in either `WebpackDevServer` or `RspackDevServer`.
8. `start.ts` registers `SIGINT` and `SIGTERM` handlers that stop the development server and exit, then calls `devServer.start()`.

## Relevant configuration call trace

The development client configuration flows through:

1. [`packages/docusaurus/src/webpack/client.ts`](./packages/docusaurus/src/webpack/client.ts) `createStartClientConfig()`.
2. `createStartClientConfig()` calls `createBaseClientConfig()`.
3. `createBaseClientConfig()` calls [`createBaseConfig`](./packages/docusaurus/src/webpack/base.ts) with `isServer: false`.
4. `createBaseConfig()` selects the compiler mode and creates the `cache` property.
5. The selected bundler instance is created in `commands/start/webpack.ts`.

The server-side build path also calls `createBaseConfig()` from [`packages/docusaurus/src/webpack/server.ts`](./packages/docusaurus/src/webpack/server.ts), but the `docusaurus start` development server creates the client compiler.

## Cache-related map

### Cache configuration

[`packages/docusaurus/src/webpack/base.ts`](./packages/docusaurus/src/webpack/base.ts) contains the shared cache setup:

- `getCacheName()` combines compiler role, mode, and locale.
- `getCacheVersion()` hashes Docusaurus version data, theme aliases, compiler targets, plugin versions, and asset settings.
- `getCacheBuildDependencies()` lists the generated Docusaurus webpack files and site configuration.
- `getCache()` disables persistent caching when `DOCUSAURUS_NO_PERSISTENT_CACHE` is set.
- For Rspack, `getCache()` returns a persistent cache with a combined version string and build dependencies.
- No development-server PID, unique process name, lock, or explicit per-process cache location is added in this configuration.

### Bundler abstraction

[`packages/docusaurus-bundler/src/currentBundler.ts`](./packages/docusaurus-bundler/src/currentBundler.ts) selects the active bundler and exposes the Rspack or Webpack implementation.

[`packages/docusaurus-bundler/src/rspack.ts`](./packages/docusaurus-bundler/src/rspack.ts) exports Rspack and `RspackDevServer` from their upstream packages.

[`packages/docusaurus-bundler/src/compiler.ts`](./packages/docusaurus-bundler/src/compiler.ts) handles one-shot compilation and closes the compiler after completion so persistent-cache data can be saved. It is not the development-server startup path and does not provide concurrent cache coordination.

### Cleanup and lifecycle

[`packages/docusaurus/src/commands/clear/clear.ts`](./packages/docusaurus/src/commands/clear/clear.ts) removes generated output, build output, and the `.cache` directories under `node_modules` or `.yarn`.

[`packages/docusaurus/src/commands/utils/clearPath.ts`](./packages/docusaurus/src/commands/utils/clearPath.ts) performs recursive removal through the shared filesystem helper.

The inspected start and filesystem code contains no existing Docusaurus process-lock helper, PID ownership helper, or persistent-cache coordination utility.

## Responsibilities map

| Area | File | Responsibility |
| --- | --- | --- |
| CLI entry | `packages/docusaurus/bin/docusaurus.mjs` | Initializes CLI environment and invokes the built CLI |
| Command registration | `packages/docusaurus/src/commands/cli.ts` | Registers `start` and other Docusaurus commands |
| Start lifecycle | `packages/docusaurus/src/commands/start/start.ts` | Loads the site, installs watchers, handles shutdown, starts server |
| Site loading and URL | `packages/docusaurus/src/commands/start/utils.ts` | Resolves site/config/locale and development URL |
| File watching | `packages/docusaurus/src/commands/start/watcher.ts` | Watches site/plugin paths and triggers reloads |
| Dev server creation | `packages/docusaurus/src/commands/start/webpack.ts` | Builds client config, creates compiler and dev server |
| Client config | `packages/docusaurus/src/webpack/client.ts` | Builds the client development configuration |
| Shared bundler config | `packages/docusaurus/src/webpack/base.ts` | Creates compiler settings and cache configuration |
| Bundler selection | `packages/docusaurus-bundler/src/currentBundler.ts` | Selects Webpack or Rspack |
| Rspack exports | `packages/docusaurus-bundler/src/rspack.ts` | Exposes Rspack and its dev server |
| One-shot compiler lifecycle | `packages/docusaurus-bundler/src/compiler.ts` | Runs and closes non-watch compilers |
| Cache cleanup | `packages/docusaurus/src/commands/clear/clear.ts` | Removes generated, build, and cache folders |

## Commands and checks

- Inspected the Phase 3 section of [`docusaurus-18-day-phase-plan.md`](./docusaurus-18-day-phase-plan.md).
- Inspected root and website package scripts.
- Inspected the contribution guide installation instructions.
- Searched and read the start, webpack, bundler, cleanup, and filesystem files listed above.
- No source build or test command was needed because Phase 3 is a mapping phase and prohibits source changes.

## Existing repository state

The pre-existing modification in [`packages/docusaurus-glob/src/globUtils.ts`](./packages/docusaurus-glob/src/globUtils.ts) was preserved. Existing planning and earlier daily-report files were also preserved.

## Daily journal

Today I traced the Docusaurus development-server path from the CLI entry point through command registration, site loading, file watching, client configuration, and dev-server creation. I also mapped where the shared base configuration creates Rspack's persistent cache settings and confirmed that bundler selection and cache cleanup live in separate packages. No source code was changed.

## Next phase

Phase 4 --- Understand the current cache implementation.
