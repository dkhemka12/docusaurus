# Phase 2 Daily Progress Report

Date: 2026-11-13

Issue: [meta/docusaurus#12517](https://github.com/meta/docusaurus/issues/12517)

## Completed

- Studied the relevant Rspack cache concepts.
- Distinguished process-local memory cache from filesystem-backed persistent cache.
- Studied why concurrent processes can conflict when they share persistent cache state.
- Reviewed Node.js process IDs, process lifecycle events, and filesystem exclusive-create behavior.
- Connected these concepts to issue #12517 without assuming that a lock file is the final solution.
- Did not edit source code.

## Simple technology notes

### Rspack's role in Docusaurus

Rspack is the compiler and bundler used to process a Docusaurus site's modules and assets and to produce the development or production output. During development it supports repeated rebuilds as files change. The repository-specific configuration and call path are intentionally reserved for Phase 3.

### Memory cache

Rspack's memory cache stores fine-grained compilation results in the current compiler process. It can speed up rebuilds handled by that same long-running process, but it does not survive process exit and is not shared with another development-server process.

### Persistent cache

Rspack's persistent cache stores compilation results on the filesystem. A later compiler process can reuse the data, which can make a fresh start faster. The cache has a directory/location and an identity such as a name, version, or compiler-specific path.

Persistent cache and incremental rebuild behavior are separate concepts: disabling the cache does not automatically disable incremental compilation.

Rspack's documentation warns not to share the same persistent cache location and cache version between builds with different configurations. More generally, processes that write the same cache files at the same time need coordination or separate storage.

### Why concurrent processes can conflict

Two development servers for one site are separate Node.js processes. If they use the same persistent-cache location and identity, both can read and write the same on-disk state. A rebuild may involve temporary directories, transactions, metadata, and replacement/removal of cache files. Interleaved operations can therefore observe incomplete state or remove files that the other process still expects.

The exact Rspack failure mode can vary by version. The Phase 1 issue evidence reported an inconsistent cache and panic on Docusaurus 3.10.2, and transaction or cache-save failures on the tested 4.0 canary setup.

This explains why the issue concerns concurrent persistent-cache writes rather than ordinary in-memory rebuilds.

### Node.js processes and PIDs

Each Node.js process has a process ID available as `process.pid`. A PID can be stored in coordination metadata to identify which process created it. A PID alone is not a permanent identity: operating systems can eventually reuse process IDs, so stale-state handling must not blindly trust an old PID.

Node.js also exposes process lifecycle events. The `exit` event runs as the process is about to exit, but its listeners must perform only synchronous operations. This matters if cleanup must remove coordination state during shutdown. Normal signals such as `SIGINT` and `SIGTERM` can also need explicit handling when graceful cleanup is required.

### File operations and exclusive creation

Node's filesystem APIs support an exclusive-create flag, commonly expressed as `wx` for opening a file for writing while failing if it already exists. This operation is useful for competing processes because it avoids a non-atomic check-then-create sequence:

1. Process A and process B both check whether a file exists.
2. Both observe that it does not exist.
3. Both attempt to create it.

With exclusive creation, the filesystem decides which creation succeeds; the other receives an existing-file error such as `EEXIST`.

Exclusive creation is not the same as a lock that automatically protects all future reads and writes. The application still needs to keep track of ownership, remove state safely, and handle crashes or stale coordination files. It must also use platform-compatible paths and error handling.

## How this relates to issue #12517

The issue's reported failure is consistent with two Docusaurus development servers sharing one filesystem-backed Rspack persistent cache. The possible solution space includes:

- giving each server a distinct cache location;
- allowing only one server to use the persistent cache and making another server fall back to a safe non-persistent mode; or
- coordinating access through another mechanism.

A lock file with exclusive creation could be one coordination mechanism, but Phase 2 does not establish that it is the correct design. Before choosing, the next phases must inspect the current Docusaurus start and cache configuration, determine lifecycle integration points, and test the actual checkout.

## Verified references

- [Rspack cache documentation](https://rspack.rs/config/cache)
  - Defines memory and persistent cache modes.
  - States that cache and incremental rebuilds are orthogonal.
  - Documents persistent cache names, versions, locations, and the warning about sharing a cache between different configurations.
- [Node.js file system documentation](https://nodejs.org/api/fs.html)
  - Documents the `node:fs` and `node:fs/promises` APIs and their concurrency considerations.
  - The `fs.open` flags section documents exclusive-create flags such as `x` and `wx`.
- [Node.js process documentation](https://nodejs.org/api/process.html)
  - Documents `process.pid` and process lifecycle events, including the synchronous-only constraint for `exit` listeners.
- [Node.js child process documentation](https://nodejs.org/api/child_process.html)
  - Documents process creation, child-process PIDs, and exit/close lifecycle events.

## Commands and checks

- Read the Phase 2 section of `docusaurus-18-day-phase-plan.md`.
- Read the Phase 1 daily report for continuity.
- Consulted the official Rspack and Node.js documentation listed above.
- No source build or test command was needed because Phase 2 is a technology-understanding phase and prohibits source changes.

## Daily journal

Today I learned the distinction between Rspack's process-local memory cache and filesystem-backed persistent cache. The issue occurs because separate development-server processes can write shared persistent state at the same time. I also reviewed how Node.js exposes PIDs and lifecycle events and how exclusive file creation can arbitrate ownership without confusing that operation with a complete lock implementation. No implementation choice was made yet.

## Next phase

Phase 3 --- Map the repository.
