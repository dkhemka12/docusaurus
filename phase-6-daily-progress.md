# Phase 6 Daily Progress Report

Date: 2026-11-19

Issue: [meta/docusaurus#12517](https://github.com/meta/docusaurus/issues/12517)

## Completed

- Used the repository's own website as the local Docusaurus test site.
- Started one development server with Rspack persistent caching enabled.
- Verified that the server compiled and responded over HTTP.
- Inspected the actual persistent-cache directories and files.
- Stopped the server and verified that the cache directory remained on disk.
- Did not change issue-related source code or edit the test site.

## Environment

- Repository: `D:\opensource\docusaurus`
- Branch: `main`
- Node.js: `v26.13.0`
- pnpm: `12.3.4`
- Rspack: `2.3.0`
- Test site: the `website` pnpm workspace project
- Site locale: `en`
- Host: `127.0.0.1`
- Port: `3100`
- Browser opening: disabled

## Exact command

The successful command was:

```powershell
pnpm --filter website start --port 3100 --host 127.0.0.1 --no-open --locale en
```

The corresponding pnpm/CLI output began the server with:

```text
$ docusaurus start "--port" "3100" "--host" "127.0.0.1" "--no-open" "--locale" "en"
[INFO] Starting the development server...
[SUCCESS] Docusaurus website is running at: http://127.0.0.1:3100/
client (Rspack 2.3.0) compiled successfully
```

One earlier attempt used an extra literal `--` argument:

```powershell
pnpm --filter website start -- --port 3100 --host 127.0.0.1 --no-open --locale en
```

That attempt passed `--port` as a site directory and failed with `ENOENT` before server startup:

```text
path: D:\opensource\docusaurus\website\--port
```

It did not indicate an issue with the repository or Docusaurus cache code.

## Evidence that the server started

After successful startup:

- The Docusaurus start command reported a running server.
- Rspack reported `client (Rspack 2.3.0) compiled successfully`.
- `http://127.0.0.1:3100/` returned HTTP `200`.
- The response contained 3,154 bytes.
- The HTML title was `Docusaurus`.

## Process observation

The running pnpm and Docusaurus processes included:

- pnpm process PID `7604`
- Docusaurus/Node process PID `2580`

The server processes were stopped after the cache and HTTP checks. Both recorded process PIDs were no longer present afterward.

## Cache location and contents

The persistent cache was located at:

```text
D:\opensource\docusaurus\website\node_modules\.cache\rspack
```

The development client cache was under:

```text
D:\opensource\docusaurus\website\node_modules\.cache\rspack\client-development
```

The cache contained:

- `rspack_v_112e1b48e51b8a3c/`
- `_stale/`
- `_meta`

The versioned cache directory contained Rspack cache files and metadata, including files with sizes of several hundred kilobytes.

## Behavior after stopping

Before stopping:

- The cache directory and versioned cache directory existed.
- The server was still running and serving HTTP successfully.

After stopping:

- `website\node_modules\.cache\rspack` still existed.
- `client-development` still existed.
- `_meta` and the versioned `rspack_v_112e1b48e51b8a3c` directory remained.

This confirms that stopping the development server does not remove or clear the persistent cache automatically. Cache cleanup requires a separate `docusaurus clear` or another explicit cache-removal operation.

## Configuration used

The run used the repository's existing Docusaurus configuration and Rspack implementation. No persistent-cache environment override was set, so the existing cache behavior was exercised.

In particular:

- `DOCUSAURUS_NO_PERSISTENT_CACHE` was not set.
- Rspack was the active bundler.
- The cache was the client-development cache for locale `en`.
- No test-site source files or Docusaurus configuration files were changed.

## Repository state

The server run did not change source or generated tracked files. Git status continued to show the pre-existing files:

- Modified: `packages/docusaurus-glob/src/globUtils.ts`
- Untracked:
  - `docusaurus-18-day-phase-plan.md`
  - `phase-1-daily-progress.md`
  - `phase-2-4-5-daily-progress.md`
  - `phase-2-daily-progress.md`
  - `phase-3-daily-progress.md`

The server's cache output is ignored by Git and was not treated as source work.

## Commands/checks

```powershell
pnpm --filter website start --port 3100 --host 127.0.0.1 --no-open --locale en
Invoke-WebRequest -Uri 'http://127.0.0.1:3100/' -UseBasicParsing -TimeoutSec 30
Get-ChildItem 'website\node_modules\.cache\rspack' -Recurse
git status --short
```

The HTTP and cache inspection commands passed. The server process was stopped after inspection.

## Daily journal

I ran one Docusaurus development server for the repository website on port 3100. It compiled successfully with Rspack 2.3.0 and returned HTTP 200. The test confirmed that the persistent cache is created at `website/node_modules/.cache/rspack/client-development/`. Stopping the server did not delete that cache: Rspack metadata and versioned cache files remained on disk. This establishes the normal single-server baseline that Phase 7 can use for comparison with concurrent-server behavior.

## Blockers

- No source or environment blocker prevented Phase 6.
- The server stop was verified through process termination and cache persistence, but a future reproduction should capture logs around an actual terminal Ctrl+C if this environment permits one.

## Next phase

Phase 7 --- Attempt to reproduce the issue.
