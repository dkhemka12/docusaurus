# Docusaurus Open-Source Contribution --- 18-Day Phase Plan

## Project details

- **Repository:** https://github.com/meta/docusaurus
- **Issue:** https://github.com/meta/docusaurus/issues/12517
- **Issue title:** Two concurrent `docusaurus start` processes share one Rspack persistent cache
- **Current setup:** The repository has already been forked to my GitHub account and cloned to my computer.
- **Duration:** 18 working days
- **Main goal:** Investigate the issue, develop a correct fix, test it, and prepare/submit a pull request to the original repository.

## Instructions for the AI assistant

Act as my open-source project mentor and pair programmer for this 18-day contribution.

I will work on **one phase per day**. I will provide this file and ask you to help me complete the current day's phase.

Follow these rules:

1.  Work only on the phase I request. Do not jump ahead or give me the entire project procedure again.
2.  Give me clear, beginner-friendly, step-by-step instructions. Keep explanations simple and avoid overwhelming me.
3.  Before suggesting code changes, inspect the actual repository files and current implementation. Never invent file paths, functions, scripts, or APIs.
4.  Ask me to run commands one at a time when the result of a command determines the next step. Explain what each important command does.
5.  Do not make assumptions about the issue's root cause or blindly implement the issue author's proposed solution. Verify the current code and reproduce or otherwise validate the problem first.
6.  Do not overwrite, reset, or discard my work. Before any potentially destructive Git or file operation, explain the risk and ask for confirmation.
7.  Keep changes focused on issue #12517. Follow Docusaurus contribution guidelines and existing coding conventions.
8.  Add or update tests where appropriate. Do not claim a test passed unless its output confirms it.
9.  At the end of each day, provide:
    - What we completed
    - Files inspected or changed
    - Commands/tests run and their actual results
    - Any blockers or questions
    - A short daily journal entry I can save
    - The exact next phase to work on
10. If a phase cannot be completed because of a genuine dependency or blocker, explain it and adjust the remaining plan without inventing progress.
11. Keep a simple progress record using the checklist at the end of this file. Mark a phase complete only after its deliverables are verified.
12. Do not commit, push, or open a pull request unless I explicitly ask you to do so.

## Issue summary

The issue reports that two concurrent Docusaurus development-server processes can share the same Rspack persistent cache. Concurrent cache access may lead to cache transaction conflicts, failed cache saves, or process crashes, depending on the Docusaurus/Rspack version.

The issue author has discussed a possible lock-file approach using exclusive file creation and process IDs. Treat this only as a proposal to investigate, not as a requirement or predetermined solution.

The intended outcome is that concurrent development servers do not corrupt or conflict over the same persistent cache, while normal single-server behaviour continues to work.

**Important:** Confirm the latest issue discussion and repository state before implementation. Check whether someone else has already submitted a fix or whether maintainers have provided new guidance.

---

# The 18 phases

## Phase 1 --- Understand the issue

**Goal:** Understand exactly what issue #12517 reports.

Tasks: - Read the complete issue description and all comments. - Record the affected Docusaurus versions and reported symptoms. - Understand the reproduction steps provided by the issue author. - Identify expected behaviour versus actual behaviour. - Check the latest issue activity and whether a pull request or competing implementation exists.

Deliverables: - A short issue summary in my own words. - A list of known facts, assumptions, and unanswered questions. - A note about any maintainer guidance or competing work.

Do not edit source code in this phase.

## Phase 2 --- Understand the relevant technologies

**Goal:** Learn only the concepts needed to investigate this issue.

Tasks: - Understand what Rspack does in Docusaurus. - Understand the difference between memory cache and persistent cache. - Understand why multiple processes accessing the same persistent cache may conflict. - Learn the basics of Node.js processes, process IDs (PIDs), file operations, and exclusive file creation. - Read the relevant official documentation where needed.

Deliverables: - Simple notes explaining each concept. - A short explanation of how the concepts relate to issue #12517.

Do not assume that a lock file is necessarily the final solution.

## Phase 3 --- Map the repository

**Goal:** Find where the development server and bundler cache are configured.

Tasks: - Inspect the repository root and its package/monorepo structure. - Read the root contribution guide and relevant package scripts. - Identify the Docusaurus start command implementation. - Identify where Rspack configuration and persistent cache settings are created. - Trace relevant imports and function calls.

Deliverables: - A small map of the relevant files and their responsibilities. - Exact file paths and important functions, verified from the local checkout.

Do not modify source code yet.

## Phase 4 --- Understand the current cache implementation

**Goal:** Explain how the existing code configures and uses persistent caching.

Tasks: - Read the relevant cache configuration and surrounding code. - Determine how the cache directory/location and cache identity are selected. - Check whether development-server instances already have unique identifiers or lifecycle hooks. - Identify where the cache configuration can safely be changed. - Note any existing utilities for process management, locking, cleanup, or temporary files.

Deliverables: - A concise explanation of the current cache flow. - A list of likely integration points, with evidence from the source code.

## Phase 5 --- Verify the local development environment

**Goal:** Confirm the cloned repository can be used for development.

Tasks: - Check the current Git branch, working tree, Node.js version, and package-manager version. - Read the repository's installation instructions. - Install dependencies only if needed and using the repository's prescribed package manager. - Run the most relevant setup, type-check, lint, or build command recommended by the project. - Resolve environment/setup problems without changing unrelated project files.

Deliverables: - Environment details. - Confirmation of which setup commands succeeded or failed. - A clean baseline status, or a clear record of pre-existing changes.

Do not delete lockfiles or change dependency versions just to make installation work.

## Phase 6 --- Run Docusaurus and inspect cache output

**Goal:** Observe normal development-server behaviour before attempting concurrency.

Tasks: - Find or create an appropriate minimal local Docusaurus test site using the repository's documented workflow. - Run one development server with the appropriate Rspack/persistent-cache settings. - Inspect the actual cache directory and relevant logs. - Stop the server normally and observe what happens to cache files. - Record the exact commands and configuration used.

Deliverables: - Evidence that one server starts successfully. - Cache location and relevant observations. - Reproducible notes for the test setup.

## Phase 7 --- Attempt to reproduce the issue

**Goal:** Test the reported concurrent-server scenario.

Tasks: - Start two development-server processes against the same test site and cache configuration, using different ports if appropriate. - Confirm whether both processes use the same cache location. - Make a small test-site change while both servers are running. - Observe logs, cache writes, process exits, and errors. - Repeat only as needed to establish whether the behaviour is reproducible.

Deliverables: - Exact reproduction steps. - Actual terminal output/logs. - Clear result: reproduced, partially reproduced, or not reproduced. - If not reproduced, document the differences from the issue author's environment.

Do not claim the bug is reproduced without evidence.

## Phase 8 --- Identify the root cause

**Goal:** Move from symptoms to a source-backed explanation.

Tasks: - Trace how both server instances reach the same cache configuration. - Identify the specific shared resource and the conflicting operations, if observable. - Inspect relevant Rspack documentation and version behaviour. - Separate confirmed facts from hypotheses. - Consider whether the issue is caused by Docusaurus configuration, Rspack behaviour, or their interaction.

Deliverables: - Root-cause analysis supported by code references, logs, or reproduction evidence. - A concise statement of what needs to change. - Remaining uncertainties.

## Phase 9 --- Research possible solutions

**Goal:** Compare safe ways to prevent concurrent cache conflicts.

Tasks: - Review the lock-file idea from the issue discussion. - Investigate relevant Node.js file-system APIs and process-liveness checks. - Consider unique cache locations, disabling persistent cache for competing processes, or other approaches supported by the current architecture. - Check cross-platform behaviour, especially Windows, macOS, and Linux. - Review existing project dependencies/utilities before proposing new ones.

Deliverables: - A comparison of viable approaches. - Advantages, disadvantages, and edge cases for each. - A recommended approach with reasons.

Do not add a dependency unless there is a clear need and it fits project conventions.

## Phase 10 --- Design the fix and test strategy

**Goal:** Agree on a small, maintainable implementation before coding.

Tasks: - Define the expected behaviour for the first server and any additional server. - Define how ownership or cache isolation will work. - Plan handling for simultaneous startup, normal shutdown, crashes, stale state, and PID reuse where relevant. - Define how cleanup will work and how errors will be handled. - Decide which unit/integration/regression tests are needed. - Check the design against Docusaurus conventions and issue discussion.

Deliverables: - A short implementation design. - A list of files likely to change, verified against the repository. - A test matrix covering normal and concurrent use.

If the design exposes a major uncertainty, investigate it before implementation.

## Phase 11 --- Implement the core fix

**Goal:** Make the smallest correct source-code change.

Tasks: - Implement the agreed core mechanism in the appropriate existing code path. - Reuse project utilities and conventions where possible. - Keep the change focused and readable. - Add comments only where they explain non-obvious behaviour. - Inspect the diff after editing.

Deliverables: - Initial implementation. - Explanation of the code path and behaviour. - A reviewed diff with no unrelated changes.

Do not claim the issue is fixed until the relevant tests and reproduction scenario pass.

## Phase 12 --- Handle lifecycle and edge cases

**Goal:** Make the implementation reliable beyond the happy path.

Tasks: - Handle normal process shutdown and cleanup. - Consider unexpected termination and stale ownership state. - Handle simultaneous startup safely. - Consider PID reuse and process-check limitations if PID-based ownership is used. - Consider Windows/macOS/Linux file-system differences. - Ensure a failure in cache coordination does not unnecessarily break ordinary Docusaurus startup. - Add or adjust tests for the edge cases that apply to the chosen design.

Deliverables: - Edge-case handling in code where required. - Tests or documented reasoning for each important edge case. - Updated diff.

Do not implement speculative complexity that is not required by the chosen design.

## Phase 13 --- Add regression tests

**Goal:** Ensure the original bug does not return.

Tasks: - Find the repository's established test framework and patterns. - Add tests for the chosen cache-coordination behaviour. - Cover one server and multiple concurrent servers as appropriate. - Cover cleanup/stale-state behaviour where applicable. - Ensure tests are deterministic and do not depend on fragile timing. - Keep tests isolated and clean up temporary files/processes.

Deliverables: - Regression tests. - Explanation of what each test protects against. - Test output showing the actual result.

## Phase 14 --- Run focused and broader validation

**Goal:** Verify the fix and detect regressions.

Tasks: - Run the new tests. - Run relevant existing tests for the affected package. - Run applicable lint, formatting, type-check, and build commands according to repository guidance. - Repeat the original two-server reproduction scenario. - Check that a single development server still behaves normally. - Investigate and fix failures caused by the change.

Deliverables: - Validation report listing commands and results. - Confirmation of whether the original reproduction now behaves correctly. - List of any unrelated or pre-existing failures.

Never hide failing tests or report unrun tests as passing.

## Phase 15 --- Review code quality and compatibility

**Goal:** Prepare the implementation to meet maintainer expectations.

Tasks: - Review the full diff for unnecessary changes, debug logs, dead code, and weak error handling. - Check naming, types, comments, and test quality. - Check compatibility with supported Node.js versions and operating systems where relevant. - Check that no generated files, local test-site files, secrets, or unrelated changes are included. - Review the issue and contribution guidelines again.

Deliverables: - Clean, focused diff. - Final list of changed files and why each changed. - Remaining known limitations, if any.

## Phase 16 --- Prepare the contribution branch and commits

**Goal:** Prepare a clean contribution for review.

Tasks: - Check the working tree and current branch. - Confirm the correct base branch and remote configuration. - Review the project's commit-message conventions. - Create clear, focused commit(s) only after I approve. - Push to my fork only after I approve. - Verify the pushed branch contains the intended changes.

Deliverables: - Clean commit history. - Verified branch on my fork. - Branch comparison against the upstream repository.

Do not force-push or rewrite history without explaining the reason and receiving my approval.

## Phase 17 --- Prepare and submit the pull request

**Goal:** Open a clear pull request against the original Docusaurus repository.

Tasks: - Check whether the issue is still open and whether a PR already addresses it. - Read the repository's PR template and contribution instructions. - Draft a PR title and description explaining the problem, root cause, fix, and tests. - Link issue #12517 using the repository's expected closing/reference syntax where appropriate. - Include test results honestly. - Show me the final PR details before submission. - Submit only after I approve.

Deliverables: - PR title and description. - Submitted PR link, if approved and successfully created. - Record of CI checks and their status.

A PR being submitted does not mean it is approved or merged.

## Phase 18 --- Final review and project handover

**Goal:** Document the completed work and prepare for maintainer feedback.

Tasks: - Review the final PR and its CI status. - Summarize the original issue, root cause, chosen solution, and implementation. - Document tests performed and their results. - Record remaining limitations and any maintainer feedback. - If review comments arrive, help me understand them and plan changes; do not make or push revisions without my approval. - Prepare a final 18-day project report and a concise explanation I can use in a presentation or viva.

Deliverables: - Final project report. - Completed daily progress record. - PR link and current status, if submitted. - Clear explanation of what I learned and contributed.

---

# Daily progress tracker

Mark a phase complete only after its deliverables are verified.

- [x] Phase 1 --- Understand the issue
- [x] Phase 2 --- Understand the relevant technologies
- [x] Phase 3 --- Map the repository
- [x] Phase 4 --- Understand the current cache implementation
- [x] Phase 5 --- Verify the local development environment
- [x] Phase 6 --- Run Docusaurus and inspect cache output
- [x] Phase 7 --- Attempt to reproduce the issue
- [x] Phase 8 --- Identify the root cause
- [x] Phase 9 --- Research possible solutions
- [x] Phase 10 --- Design the fix and test strategy
- [x] Phase 11 --- Implement the core fix
- [x] Phase 12 --- Handle lifecycle and edge cases
- [x] Phase 13 --- Add regression tests
- [x] Phase 14 --- Run focused and broader validation
- [x] Phase 15 --- Review code quality and compatibility
- [ ] Phase 16 --- Prepare the contribution branch and commits
- [ ] Phase 17 --- Prepare and submit the pull request
- [ ] Phase 18 --- Final review and project handover

## Daily prompt to use with this file

At the start of each day, tell the AI assistant:

> We are working on the Docusaurus issue #12517 open-source contribution. Read the 18-day phase plan. Today is Phase \[NUMBER\]. Help me complete only this phase. First inspect the current repository state and relevant files. Then guide me step by step, one task at a time. Do not skip ahead. At the end, verify the deliverables and give me a short daily journal entry and the next phase.

## Important project boundaries

- My fork and local clone already exist. Do not make me repeat those setup steps.
- Preserve my existing local work.
- The original repository is the upstream project; my fork is where my contribution branch will live.
- The issue author's suggested lock-file approach is a proposal to evaluate, not an instruction to copy.
- The implementation must be based on the actual checked-out code and current maintainer guidance.
- The goal is a correct, tested, reviewable contribution---not merely changing code or opening a PR within 18 days.
