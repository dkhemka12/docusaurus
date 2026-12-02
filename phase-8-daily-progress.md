# Phase 8 Daily Progress Report

Date: 2026-11-26

Issue: [meta/docusaurus#12517](https://github.com/meta/docusaurus/issues/12517)

## Completed

- Traced how `docusaurus start` builds and starts the client compiler.
- Verified that each server derives the same persistent-cache identity for the same site, locale, and configuration.
- Connected the shared cache path to the concurrent filesystem errors captured during Phase 7.
- Checked the Rspack persistent-cache documentation and confirmed the installed Rspack version is 2.3.0.
- Separated code/log-confirmed facts from the remaining inference about Rspack's internal write transaction.
- Did not modify source code or begin researching solution alternatives.

## Source trace

1. `start.ts` calls `createWebpackDevServer()` for the loaded site ([start.ts](./packages/docusaurus/src/commands/start/start.ts#L50)).
2. `webpack.ts` creates a start client config, instantiates a compiler, and wraps the compiler in `RspackDevServer` ([webpack.ts](./packages/docusaurus/src/commands/start/webpack.ts#L139), [compiler creation](./packages/docusaurus/src/commands/start/webpack.ts#L175), [RspackDevServer](./packages/docusaurus/src/commands/start/webpack.ts#L213)).
3. `client.ts` obtains the base client config from `createBaseConfig()` ([client.ts](./packages/docusaurus/src/webpack/client.ts#L33)).
4. `base.ts` names the compiler `client` and constructs the cache name from compiler role, mode, and locale. Its cache version uses site/build configuration inputs, not a process ID. For Rspack, it enables `type: 'persistent'` and sets that deterministic name/version ([base.ts](./packages/docusaurus/src/webpack/base.ts#L93), [cache name](./packages/docusaurus/src/webpack/base.ts#L106), [cache version](./packages/docusaurus/src/webpack/base.ts#L111), [Rspack persistent config](./packages/docusaurus/src/webpack/base.ts#L155)). No per-server cache location or ownership coordination is configured there. The `DOCUSAURUS_NO_PERSISTENT_CACHE` environment variable is an existing opt-out ([base.ts](./packages/docusaurus/src/webpack/base.ts#L150)).

For two `start` processes using the same checkout, site configuration, and locale, these inputs are the same. The port is part of the dev-server setup, not the cache identity. Phase 7 directly confirmed both processes used:

```text
website/node_modules/.cache/rspack/client-development/rspack_v_112e1b48e51b8a3c
```

## Evidence and causal assessment

### Confirmed

- Docusaurus configures a Rspack persistent cache for the development client.
- The cache identity is deterministic for the same compiler role, mode, locale, and build inputs; no process-specific identifier is included in the inspected configuration.
- The two concurrent Phase 7 servers reported the same cache directory.
- During that run, one server failed to create `.temp/snapshot_missing/0.pack` because the file already existed; the other failed to remove `.temp` because it was not empty. Both then reported that persistent caching was disabled for that session. These logs are recorded in [phase-7-daily-progress.md](./phase-7-daily-progress.md#actual-concurrent-cache-errors).
- Both servers returned HTTP 200. This run demonstrated cache-save failures, not a Docusaurus server crash.
- Rspack's cache documentation describes persistent cache as filesystem storage, with `node_modules/.cache/rspack` as the default storage directory. It says cache names select storage locations and warns against sharing one location/version between builds with different configurations. The docs do not explicitly establish whether concurrent writers with the same configuration are supported: [Rspack Cache documentation](https://rspack.rs/config/cache).
- The repository pins `@rspack/core` 2.3.0 in [pnpm-lock.yaml](./pnpm-lock.yaml#L6265). The Rspack docs identify `cache.storage.location` as available since 2.1.8, so that option exists in the pinned major/minor line; this is version context, not a solution recommendation.
- Existing cache tests verify version invalidation for selected build inputs, but do not test concurrent compiler processes or cache ownership ([base.test.ts](./packages/docusaurus/src/webpack/__tests__/base.test.ts#L159)).

### Root-cause conclusion

The confirmed Docusaurus-side cause is that separate development-server processes are configured to use the same persistent-cache identity and storage path, without process-level isolation or coordination. The Phase 7 errors show conflicting operations in the shared Rspack temporary cache area. The defect is therefore at the Docusaurus/Rspack integration boundary: Docusaurus exposes the same mutable persistent cache to concurrent compilers, and the observed Rspack cache writes do not complete safely under that concurrent access.

The exact internal Rspack transaction that produced each error is not proven by the Docusaurus source or captured logs alone. Those logs support a concurrent-write/cleanup race as the explanation, but a source-level trace inside Rspack's native cache backend or a lower-level filesystem trace would be needed to prove the precise operation ordering.

A separate Rspack report, [issue #11949](https://github.com/web-infra-dev/rspack/issues/11949), describes a similar persistent-cache cleanup failure and panic. It was closed as not planned after maintainers requested a reproduction, so it is corroborating symptom context only, not confirmation of this root cause.

## What needs to change

Concurrent `docusaurus start` processes must not perform uncoordinated mutable writes to the same Rspack persistent-cache location. The exact mechanism is intentionally left for Phase 9 to compare.

## Remaining uncertainties

- The exact ordering and internal ownership semantics of Rspack 2.3.0's `.temp` writes and cleanup were not traced in the native cache backend.
- The reported panic/abort was not observed on this Windows run; both servers continued to serve HTTP 200.
- Phase 7 used the current repository website and Rspack 2.3.0, rather than the issue author's original environment, so behavior may differ across Rspack/Docusaurus versions and operating systems.

## Validation and repository changes

- No application source files were changed for Phase 8.
- `git diff --check` passed for the current worktree; the new report and checklist update are documentation-only.
- Created this report and marked only Phase 8 complete in [docusaurus-18-day-phase-plan.md](./docusaurus-18-day-phase-plan.md#L395).

## Daily journal

I traced both development-server processes to the same deterministic Rspack persistent-cache configuration. The source does not include a per-process cache identity or coordination, and the Phase 7 logs show both processes colliding in the same `.temp` cache area. This supports an integration-level root cause: concurrent Docusaurus servers share a mutable cache that exhibited conflicting writes. The exact internal Rspack transaction and the crash reported in the issue remain unverified.

## Next phase

Phase 9 --- Research possible solutions.
