# Phase 1 Daily Progress Report

Date: 2026-11-12

Issue: [meta/docusaurus#12517](https://github.com/meta/docusaurus/issues/12517)

## Completed

- Read the complete issue description.
- Read the only issue comment currently visible.
- Checked the current issue state and activity.
- Searched the upstream Docusaurus repository for related pull requests and issues.
- Recorded the reported versions, symptoms, reproduction steps, expected behavior, actual behavior, and open questions.
- Did not edit source code.

## Issue summary in my own words

When two `docusaurus start` processes run for the same site at the same time, they use the same Rspack development persistent-cache directory and cache identity. If both processes recompile and save the cache, their writes can interfere with each other. In Docusaurus 3.10.2 this can leave the cache inconsistent and cause the next start to abort with an Rspack Rust panic. In the reported 4.0.0 canary setup, Rspack's transaction guard prevented some corruption but concurrent servers still produced cache-save failures and one run aborted during the session.

The expected behavior is that a second development server cannot corrupt or conflict with the first server's persistent cache. It should either use a separate cache or run without persistent caching, while a normal single-server workflow continues to work.

## Verified facts

- Issue title: `Two concurrent docusaurus start processes share one Rspack persistent cache: next start panics (3.10) or a server aborts (4.0 canary)`.
- The issue is open.
- The issue was created on 2026-09-28 and was last updated on 2026-10-09.
- Reported Docusaurus setups:
  - Docusaurus 3.10.2 with `@docusaurus/faster` 3.10.2 and `@rspack/core` 1.7.12.
  - Docusaurus 4.0.0-canary-6848 with `@rspack/core` 2.2.7.
- Reported Node.js versions were 22.12.0 and 24.21.0 on macOS.
- The issue author reports that two concurrent development servers reproduce the problem, while the tested single-server case did not.
- The provided reproduction starts servers on ports 3100 and 3101, edits Markdown and CSS files three times while both are running, stops both servers, and starts the first server again.
- On the reported 3.10.2 setup, the two-server reproduction caused a panic on restart in 5 out of 5 rounds after clearing the cache.
- On the reported 4.0 canary setup, the restart did not panic in 5 rounds, but one running server aborted in 1 round and the other rounds reported failed cache saves.
- `docusaurus clear` was reported to repair the 3.10.2 cache until the concurrent-server situation happened again.
- The issue author reports that `docusaurus build` uses a different production cache version and was not part of the observed conflict.
- Disabling persistent caching for the second server was reported as avoiding the panic in the tested larger-site setup.

## Known assumptions

- The conflict is caused by concurrent access to the shared development persistent cache, but the exact safe integration point and final solution still need to be verified against the current checkout.
- The issue author's lock-file proposal is a possible direction, not an accepted design or maintainer requirement.
- The issue author's reported results are evidence to reproduce and validate, not a substitute for testing the current repository.

## Unanswered questions

- Does the current `main` checkout still reproduce the problem with its current Rspack and Docusaurus versions?
- Where should coordination be implemented in the current start/cache flow?
- Should a competing server receive a unique cache, disable persistent caching, or use another behavior?
- What should happen when a process exits unexpectedly and leaves stale coordination state?
- What cross-platform file and process-lifecycle behavior is required?
- What regression test can reliably verify the behavior without introducing flaky concurrent tests?

## Maintainer guidance and competing work

- No maintainer guidance or assignment was present in the issue data retrieved today.
- The issue author stated that they would be willing to fix the issue and described a lock-file experiment against Docusaurus 3.10.2. They had not opened a pull request in the issue description.
- One later issue comment from `AayaanChoudhary` said they wanted to investigate the issue, reproduce it, add a regression test, and develop a fix, and asked to be assigned.
- The upstream pull-request search found no pull request directly referencing issue #12517. Searches for related concurrent-start/persistent-cache work also found no confirmed competing implementation for this issue.

## Repository state

- The repository checkout was inspected at `D:\opensource\docusaurus`.
- The working tree already contained a modification to `packages/docusaurus-glob/src/globUtils.ts`; it was preserved and not changed during Phase 1.
- `docusaurus-18-day-phase-plan.md` was already an untracked local planning file; it was preserved and its Phase 1 checklist entry was marked complete after verifying the deliverables.
- No source code was changed for the issue during Phase 1.

## Commands and checks

- Inspected the phase plan and repository root.
- Checked `git status --short`.
- Read issue #12517 and its comments through the upstream GitHub repository.
- Searched upstream pull requests and issues for related work.
- No test or build command was needed because Phase 1 explicitly prohibits source changes and focuses on issue understanding.

## Daily journal

Today I established what issue #12517 reports instead of assuming that the proposed lock file is the answer. The reported failure occurs when two Docusaurus development servers share and concurrently save one Rspack development persistent cache. I recorded the affected versions, observed symptoms, reproduction sequence, expected behavior, and the remaining questions that must be answered by inspecting and testing the current repository. No issue-related source code was changed.

## Next phase

Phase 2 --- Understand the relevant technologies.
