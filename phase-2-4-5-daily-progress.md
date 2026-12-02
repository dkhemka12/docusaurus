# Daily Progress Report: Phases 2, 4, and 5

Date: 2026-11-18

Issue: [meta/docusaurus#12517](https://github.com/meta/docusaurus/issues/12517)

## Scope completed

Today covered the requested phases only:

- Phase 2: Understand the relevant technologies.
- Phase 4: Understand the current cache implementation.
- Phase 5: Verify the local development environment.

Phase 2 had already been completed and documented in `phase-2-daily-progress.md`; it was reviewed again for continuity and was not duplicated or changed. Phase 3 remains unchecked because it was not requested as a phase to complete today.

No issue-related source-code changes were made today.

## Phase 2 confirmation

The existing Phase 2 notes were verified:

- Rspack provides process-local memory caching and filesystem-backed persistent caching.
- Memory cache is tied to one compiler process and does not survive process exit.
- Persistent cache can be reused by later processes and therefore creates shared on-disk state.
- Concurrent processes writing the same persistent cache can interfere with transactions, temporary directories, metadata, or replacement/removal operations.
- Node.js exposes the current PID through `process.pid`.
- Node's `wx` filesystem flag provides exclusive creation, but exclusive creation alone is not a complete runtime lock or stale-state strategy.

The existing notes remain in `phase-2-daily-progress.md`.

## Phase 4: Current cache implementation

### Cache configuration

The primary implementation is `packages/docusaurus/src/webpack/base.ts`.

`createBaseConfig()` creates separate compiler configurations for `client` and `server`. The local `getCacheName()` function returns:

```text
<client|server>-<development|production>-<locale>
```

`getCacheVersion()` hashes Docusaurus version data, theme aliases, compiler targets, plugin versions, and the asset inline-size setting. The cache configuration also declares the Docusaurus webpack files and site config as build dependencies.

For Rspack, Docusaurus returns a persistent cache configuration with:

- `type: 'persistent'`
- a `version` combining the cache name and generated version hash
- the calculated build dependencies

Docusaurus does not set a per-process cache name, PID, or unique storage location here. Because no explicit Rspack storage directory or location is provided, Rspack's default filesystem cache directory applies. The repository issue and the `clear` command identify the effective cache tree under the site dependency/cache folders, including `node_modules/.cache`.

If `DOCUSAURUS_NO_PERSISTENT_CACHE` is set, `getCache()` returns `undefined` instead. This is the existing opt-out path relevant to the issue.

### Development-server lifecycle

`packages/docusaurus/src/commands/start/webpack.ts` creates the client compiler from the generated configuration and wraps it in either `WebpackDevServer` or `RspackDevServer`.

`packages/docusaurus/src/commands/start/start.ts` registers `SIGINT` and `SIGTERM` handlers that stop the development server and then exit. These are server lifecycle hooks, not persistent-cache ownership or cleanup hooks. No cache lock or cache-specific coordination is performed before the compiler is created or when the server stops.

`packages/docusaurus-bundler/src/compiler.ts` closes one-shot compilers after builds so persistent-cache data can be saved. This is relevant to build completion, but it does not coordinate concurrent development-server compilers.

### Cache cleanup and related utilities

`packages/docusaurus/src/commands/clear/clear.ts` removes generated files, build output, and the `.cache` directory under `node_modules` or `.yarn`. `clearPath.ts` delegates recursive removal to the shared filesystem helper. This is bulk cleanup, not ownership-aware cache coordination.

The inspected repository code contains no existing Docusaurus lock utility, PID-based cache ownership helper, or cache-specific temporary-file lifecycle helper. Existing filesystem helpers provide normal operations such as `readFile`, `writeFile`, `rm`, and `mkdtemp`, but no issue-specific locking abstraction was found.

### Likely integration points

These are investigation points, not an implementation decision:

1. The Rspack cache object returned by `getCache()` in `packages/docusaurus/src/webpack/base.ts`, where cache mode, identity, and location-related options are selected.
2. The start lifecycle in `packages/docusaurus/src/commands/start/start.ts`, before the development compiler/server starts and during shutdown.
3. The existing `DOCUSAURUS_NO_PERSISTENT_CACHE` branch in `base.ts`, if a safe fallback for a competing server is selected.

No choice between a unique cache, disabled persistent cache, or a coordination mechanism was made today.

## Phase 5: Environment verification

### Environment

- Repository: `D:\opensource\docusaurus`
- Branch: `main`
- Node.js: `v26.13.0`
- pnpm: `12.3.4`
- Git: `2.51.0.windows.1`
- Required Node version: `>=26.13`
- Required pnpm version: `>=12.3.4`
- Rspack catalog version: `^2.3.0`
- Resolved lockfile version: `@rspack/core@2.3.0`

### Installation and validation

The repository's contribution guide says to run `pnpm install` from the root after cloning and identifies `pnpm --filter website start` as the development server command.

Commands run today:

1. `pnpm install --frozen-lockfile`
   - Passed.
   - All 47 workspace projects were checked.
   - The lockfile passed supply-chain policy checks and was already up to date.
2. `pnpm build:packages`
   - Passed.
   - All 36 publishable packages built successfully.
3. `pnpm typecheck:tests`
   - Passed.
   - `tsc -p tsconfig.tests.json` completed successfully.
4. `git diff --check`
   - Passed.

### Baseline worktree status

Pre-existing work was preserved:

- Modified: `packages/docusaurus-glob/src/globUtils.ts`
- Untracked planning/report files:
  - `docusaurus-18-day-phase-plan.md`
  - `phase-1-daily-progress.md`
  - `phase-2-daily-progress.md`

No dependency versions, lockfiles, or unrelated source files were changed.

## Blockers and questions

- No environment blocker remains.
- The exact cache directory observed during a live development-server run has not yet been recorded; that belongs to Phase 6.
- Reproducing two concurrent servers belongs to Phase 7 and was not attempted.
- The repository map and full import trace belong to Phase 3 and remain intentionally incomplete.

## Daily journal

Today I confirmed that the current Docusaurus code enables Rspack persistent caching for both client and server development configurations using names based on compiler role, mode, and locale, but not on a development-server process. The start command has shutdown handling but no cache coordination, while the clear command removes the shared cache tree. The development environment is ready: dependencies are installed from the frozen lockfile, all packages build, and test type-checking passes. No implementation was selected or changed.

## Next phase

The next unchecked phase in the plan is **Phase 3 --- Map the repository**. After that, Phase 6 can observe one live development server and its actual cache output.
