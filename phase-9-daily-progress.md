# Phase 9 Daily Progress Report

Date: 2026-11-26

Issue: [meta/docusaurus#12517](https://github.com/meta/docusaurus/issues/12517)

## Completed

- Reviewed the lock-file proposal and the reported reproduction results in issue #12517.
- Compared lock-based ownership, per-process cache locations, disabling persistent caching, and using a third-party lock utility.
- Checked Node.js filesystem and process APIs for exclusive creation and stale-owner detection.
- Checked the repository's filesystem helpers, current cache opt-out, cache cleanup behavior, and existing dependencies.
- Recommended a lock-gated persistent cache with a no-persistent-cache fallback as the leading candidate for Phase 10, subject to resolving the lifecycle and stale-lock edge cases below.
- Made no source-code or dependency changes.

## Current implementation and repository prior art

- `createBaseConfig()` already supports `DOCUSAURUS_NO_PERSISTENT_CACHE`; for the Rspack development config, an undefined cache setting falls back to Rspack's in-memory development cache ([base.ts](./packages/docusaurus/src/webpack/base.ts#L150)).
- The start command creates its client compiler after loading the site. Its shutdown handlers call `devServer.stop()` and then exit; lock release must not happen before the compiler/server has finished stopping ([start.ts](./packages/docusaurus/src/commands/start/start.ts)).
- `@docusaurus/fs` wraps `node:fs/promises` and has `writeFile`, `mkdir`, `rename`, and `rm` operations. Its `outputFile()` helper accepts normal `writeFile` options, including a `flag`; the fs wrapper's queue is process-local and does not coordinate separate Node processes ([fs.ts](./packages/docusaurus-fs/src/fs.ts#L42), [fsUtils.ts](./packages/docusaurus-fs/src/fsUtils.ts#L31)).
- A repository test verifies forwarding the `wx` flag, and the redirects plugin uses `wx` to prevent overwriting an existing file. These are examples of exclusive file creation, not an existing process-lock helper ([fs.test.ts](./packages/docusaurus-fs/src/__tests__/fs.test.ts#L25), [writeRedirectFiles.ts](./packages/docusaurus-plugin-client-redirects/src/writeRedirectFiles.ts#L103)).
- No existing lock-management utility or `proper-lockfile` dependency was found in the repository package manifests.
- `docusaurus clear` removes the entire site `.cache` directory under `node_modules` or `.yarn` ([clear.ts](./packages/docusaurus/src/commands/clear/clear.ts#L45)). Therefore, a lock placed inside that tree could itself be removed by a concurrent `docusaurus clear`.

## Approaches compared

| Approach | Advantages | Disadvantages and edge cases |
| --- | --- | --- |
| **Exclusive lock; other starts disable persistent caching** | Keeps the shared warm cache for one owner; prevents a second server from writing it; reuses the existing opt-out instead of adding a dependency. The issue author reports 0/5 restart panics with their lock prototype, versus 5/5 without it on Docusaurus 3.10.2. | Requires correct stale-lock recovery, ownership-safe release, and startup/shutdown ordering. A PID may be reused; `process.kill(pid, 0)` only probes whether that PID currently exists and cannot prove it is the original owner. Abrupt termination leaves stale state. A lock under `.cache` can be removed by `docusaurus clear`. The author did not test this prototype on the 4.0 canary. |
| **Give each server a unique persistent-cache location** | Direct isolation; no stale PID or lock ownership protocol; both servers retain disk-backed persistence while they run. | Prevents cache sharing across restarts if the path includes a process-specific value, so startup reuse is reduced and cache directories can accumulate. Cleanup must not delete an active instance's data. Rspack documents `cache.storage.location` as available since 2.1.8, but the issue's Docusaurus 3.10.2 reproduction used Rspack 1.7.12, so this exact API does not cover that reported version. A distinct `version` alone is not sufficient: Rspack documents that version changes invalidate/overwrite the cache rather than keeping independent versions. |
| **Disable persistent cache for every dev server** | Simplest race avoidance; no filesystem ownership state; Rspack keeps its process-local memory cache for development rebuilds. The project already has an opt-out. The issue author reported 0/4 restart panics when the competing server used the opt-out. | Gives up persistent reuse for all starts, including the normal single-server case; may increase startup/rebuild work. It is broader than needed if only a competing server must fall back. The reported test was on the author's 3.10.2 setup, not this checkout. |
| **Add a cross-platform lock package** | Could provide a maintained abstraction for acquisition, stale-lock policy, and release. | No such utility is currently present. Adds dependency and compatibility/maintenance surface; its guarantees still need review for Windows, Unix-like platforms, network filesystems, stale owners, and interaction with `clear`. No dependency is justified by current evidence alone. |

### Node.js and cross-platform observations

- Node's `node:fs/promises` `writeFile()`/`open()` supports exclusive creation with `wx`. This avoids a racy `exists()`-then-create sequence: the filesystem arbitrates which process creates the file first.
- Node documents the exclusive `x` flag for Windows and POSIX platforms, but warns that exclusive creation might not work reliably on network filesystems. It is therefore a reasonable primitive for ordinary local caches, not a universal distributed lock guarantee.
- Node documents `process.kill(pid, 0)` as a process-existence probe. A liveness check has a time-of-check/time-of-use window; PIDs can be reused, and permission errors must not be interpreted as proof that an owner is dead. Stale-lock reclamation needs a conservative, atomic policy.
- The `process` `'exit'` event permits only synchronous cleanup. Normal signal handling can perform asynchronous shutdown work, but abrupt termination cannot be relied on to run cleanup. A lock must remain held until the original compiler has stopped, then be released only by its owner.
- The same Node APIs are available on Windows, macOS, and Linux. The repository has existing Windows coverage for `wx` forwarding, but no integration test validating cross-process lock behavior on all three operating systems. Network-mounted workspaces need separate caution.

## Recommendation for Phase 10

Carry forward **exclusive lock ownership with a no-persistent-cache fallback for competing starts** as the preferred design candidate:

1. It addresses the exact concurrent-writer condition without making the ordinary single-server cache unique or discarding its warm cache.
2. The loser can reuse `DOCUSAURUS_NO_PERSISTENT_CACHE`, an existing repository-supported fallback.
3. The issue author reports the lock prototype prevented the 3.10.2 restart-panic repro in five attempts, while explicitly noting they had not tested it on the 4.0 canary.
4. It does not require adding a package if the repository's existing filesystem API is sufficient.

This is a candidate, not an implementation-ready design. Phase 10 must resolve stale-lock ownership and PID reuse, safe release after server shutdown, simultaneous stale-lock takeover, and what happens if `clear` removes the lock while a server is active. If those guarantees cannot be made small and reliable, a conservative no-persistent-cache fallback or a unique cache path should be reconsidered. Do not rely on a process-specific `version` as a substitute for a distinct cache location. The mitigation has not been tested against the current checkout's Rspack 2.3.0 reproduction.

## External references

- [Issue #12517 and its lock proposal](https://github.com/meta/docusaurus/issues/12517)
  - The author reports the baseline and mitigation trial results described above; these are issue-author results and were not independently repeated in this session.
- [Node.js v26.13.0 filesystem documentation](https://nodejs.org/download/release/v26.13.0/docs/api/fs.html)
  - Documents filesystem flags, including exclusive-create behavior, and warns about network filesystem limitations.
- [Node.js v26.13.0 process documentation](https://nodejs.org/download/release/v26.13.0/docs/api/process.html)
  - Documents process IDs, signal 0 existence checks, and synchronous-only `'exit'` listeners.
- [Rspack cache documentation](https://rspack.rs/config/cache)
  - Documents persistent storage locations, cache identity/version behavior, and the `storage.location` version history.

## Validation and repository changes

- No application source files or dependency manifests were changed.
- `git diff --check` passed for the documentation changes.
- Created this report and marked only Phase 9 complete in [docusaurus-18-day-phase-plan.md](./docusaurus-18-day-phase-plan.md#L396).

## Daily journal

I compared the lock-file proposal against per-server cache isolation and disabling persistent caching. The best current candidate is to let one server own the persistent cache and make a competing server use the existing non-persistent fallback. The issue author reports this prevented the Docusaurus 3.10.2 reproduction, and the repository already has the required cache opt-out and filesystem primitives. The design still needs careful handling of stale locks, PID reuse, server shutdown, and `docusaurus clear`; no implementation choice has been finalized.

## Next phase

Phase 10 --- Design the fix and test strategy.
