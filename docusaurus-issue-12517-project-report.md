# Docusaurus issue #12517 — implementation and validation report

Date: 2026-12-01  
Repository: `D:\opensource\docusaurus`  
Branch: `main` (`c00f04e23` at the start of this work)

## Status

The local implementation, regression tests, and Phases 10–15 validation are complete. The contribution has **not** been committed, pushed, or submitted as a pull request. Those GitHub actions remain gated on the user's explicit approval under the phase plan.

As of 2026-12-01, issue [meta/docusaurus#12517](https://github.com/meta/docusaurus/issues/12517) is open. Its latest activity is an October 9, 2026 comment from another interested contributor; a search found no pull request matching the issue. The issue's author reports that concurrent servers can conflict while writing the same Rspack persistent cache.

## Design and implementation

The agreed design lets one Rspack development server own persistent caching for a site. Other starts use the existing in-memory development cache rather than writing the same persistent cache. The coordination lock is outside the cache directory so `docusaurus clear` cannot delete the lock while a server is using it.

- Added `proper-lockfile` and its TypeScript definitions through the repository's dependency catalogs.
- Added `persistentCacheLock.ts`. It resolves the site's canonical path and manages `<siteDir>/.docusaurus-start.lock`, with a 120-second stale threshold and 30-second heartbeat.
- Updated the Rspack start path to acquire the lock before creating its compiler. A competing start, or a start unable to acquire the lock, emits a warning and disables persistent caching for that server. Webpack starts and the existing `DOCUSAURUS_NO_PERSISTENT_CACHE` opt-out remain unchanged.
- Passed the fallback option through the start configuration to the base bundler configuration. The normal single-server case keeps persistent caching.
- Updated `docusaurus clear` to acquire the same lock before removing any generated, build, or cache directories. If it cannot acquire the lock, it warns and skips cleanup rather than changing files used by an active server.
- Added tests for lock ownership/contention/reacquisition, stale-lock recovery, active-server clear protection, and the no-persistent-cache fallback.

## Validation performed

All commands below passed:

- Targeted Vitest run: 3 files, 16 tests passed.
- Start/clear Vitest suites: 4 files, 19 tests passed.
- `pnpm typecheck:tests`
- `pnpm --filter @docusaurus/core build`
- ESLint on all changed Docusaurus source and test files.
- Oxfmt check on all changed Docusaurus source and test files.
- `git diff --check`

The two-server integration run previously recorded for this implementation started servers on ports 3100 and 3101. Both served HTTP 200; the competing server reported the in-memory fallback. Both compiled after a temporary, valid MDX edit, and no concurrent cache-save errors appeared in the captured logs. The temporary content was restored.

The lock unit tests verify release and reacquisition. A separate direct shutdown harness did not reach server readiness or acquire a lock, so it was stopped; graceful shutdown and lock release via an actual terminal signal are not claimed as independently verified end-to-end.

## Changed files

- `packages/docusaurus/package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml` — dependency declaration and resolved lockfile.
- `packages/docusaurus/src/commands/start/persistentCacheLock.ts` — new lock utility and explicit fallback warnings.
- `packages/docusaurus/src/commands/start/start.ts`, `packages/docusaurus/src/commands/start/webpack.ts` — lock ownership, fallback selection, and server lifecycle wiring.
- `packages/docusaurus/src/commands/clear/clear.ts` — protect active site files during cleanup.
- `packages/docusaurus/src/webpack/base.ts`, `packages/docusaurus/src/webpack/client.ts` — pass the cache fallback into Rspack configuration.
- `packages/docusaurus/src/commands/start/__tests__/persistentCacheLock.test.ts`, `packages/docusaurus/src/commands/clear/__tests__/clear.test.ts`, `packages/docusaurus/src/webpack/__tests__/base.test.ts` — regression tests.

The separate pre-existing change in `packages/docusaurus-glob/src/globUtils.ts` was preserved and is unrelated to this issue. Existing phase reports were also preserved.

## Limitations and remaining work

- The lock is scoped to a site directory, so starts with distinct locales or cache configurations are conservatively serialized.
- Lock-based coordination assumes a local filesystem with reliable directory operations; network filesystems may not provide the same guarantees.
- Abrupt termination can leave a lock until stale recovery considers it old.
- The graceful signal-shutdown path needs a reliable end-to-end verification on the target operating systems.
- Phases 16–18 are not complete: no commit, push, pull request, CI result, or maintainer feedback exists. The phase plan remains unchecked for these phases. Before submission, confirm the final diff and obtain explicit approval for the external Git operations.

## Daily journal

We agreed on lock ownership with an in-memory fallback, implemented the coordination across Rspack start and `docusaurus clear`, added regression coverage, and passed focused tests, type-checking, the core build, lint, and formatting. The recorded two-server run served both processes successfully without cache-save conflicts. I left the pre-existing unrelated change alone. The code is still uncommitted; graceful signal cleanup and the approval-gated contribution steps remain.

## Next step

Review the final diff and shutdown limitation, then obtain explicit approval before creating a contribution commit, pushing to the fork, or opening a PR.
