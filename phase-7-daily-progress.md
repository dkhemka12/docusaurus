# Phase 7 Daily Progress Report

Date: 2026-11-19

Issue: [meta/docusaurus#12517](https://github.com/meta/docusaurus/issues/12517)

## Completed

- Started two Docusaurus development servers for the repository's `website` project against the same working tree and persistent-cache configuration.
- Used different ports so both servers could start concurrently.
- Confirmed both servers returned HTTP 200 responses.
- Confirmed both servers used the same Rspack cache identity and directory.
- Observed concurrent persistent-cache save failures from Rspack.
- Stopped both servers and verified that ports 3100 and 3101 were no longer listening.
- Restored the temporary test-site edit exactly and confirmed it has no Git diff.
- Did not modify issue-related source code.

## Exact reproduction commands

The two commands were started concurrently:

```powershell
pnpm --filter website start --port 3100 --host 127.0.0.1 --no-open --locale en
pnpm --filter website start --port 3101 --host 127.0.0.1 --no-open --locale en
```

Both processes used this same cache path:

```text
D:\opensource\docusaurus\website\node_modules\.cache\rspack\client-development\rspack_v_112e1b48e51b8a3c
```

The HTTP checks returned:

```text
port=3100;status=200;bytes=3154
port=3101;status=200;bytes=3154
```

## Actual concurrent-cache errors

The server on port 3100 reported:

```text
Rspack persistent cache save failed: Rspack FS Error: IO error:
failed to create file `...\.temp\snapshot_missing\0.pack`: The file exists.
Persistent cache has been disabled for this session.
```

The server on port 3101 reported:

```text
Rspack persistent cache save failed: Rspack FS Error: IO error:
failed to remove directory `...\.temp`: The directory is not empty.
Persistent cache has been disabled for this session.
```

The paths above are abbreviated only in this report; the terminal output contained the full path shown in the cache-path section.

## Test-site change observation

While both servers were running, a temporary edit was made to `website/docs/advanced/architecture.mdx` and then restored byte-for-byte. The first edit used an HTML comment, which is invalid in this MDX configuration. Both servers detected the change and reported the expected MDX compilation error explaining that MDX comments must use `{/* text */}`. The file was restored immediately, and both servers subsequently compiled successfully again.

This MDX syntax error is separate from the concurrent-cache result and is not treated as evidence of the issue.

## Result

**Partially reproduced.**

The concurrent cache conflict was reproduced: both servers shared the same Rspack persistent cache and produced cache-save failures involving the shared `.temp` directory. Both servers continued to serve HTTP 200 responses, and neither process visibly panicked or aborted during this run. Therefore, the cache-failure portion of issue #12517 was reproduced, but the reported panic/abort was not observed.

## Environment and differences

- Repository: `D:\opensource\docusaurus`
- Branch: `main`
- Node.js: `v26.13.0`
- pnpm: `12.3.4`
- Rspack: `2.3.0`
- Test site: the repository's existing `website` project
- Host: `127.0.0.1`
- Ports: `3100` and `3101`
- Locale: `en`
- Browser opening: disabled

This differs from the issue author's reported reproduction because it uses the current checkout and its repository website on Windows rather than a fresh Docusaurus 3.10.2 site. The observed Rspack cache failures still demonstrate the shared-cache concurrency behavior in this checkout.

## Cleanup and verification

```powershell
Get-NetTCPConnection -LocalPort 3100 -State Listen
Get-NetTCPConnection -LocalPort 3101 -State Listen
git diff --check
git diff -- website/docs/advanced/architecture.mdx
```

The port checks showed neither port listening. `git diff --check` passed, and the temporary MDX file had no diff. The ignored cache tree retained a Rspack `.temp` subdirectory containing `occasion_make_module_graph`; no tracked files were affected.

## Daily journal

Two concurrent Docusaurus development servers were run against the same website and cache. Both started and served successfully, but their shared Rspack persistent cache produced conflicting save operations: one process could not create a cache file because it already existed, while the other could not remove a non-empty temporary directory. The servers then disabled persistent caching for their sessions. This partially reproduces issue #12517 and provides concrete evidence for the next phase's root-cause analysis.

## Blockers

- No Phase 7 blocker remains.
- The exact panic/abort described by the issue was not observed in this environment.

## Next phase

Phase 8 --- Identify the root cause.
