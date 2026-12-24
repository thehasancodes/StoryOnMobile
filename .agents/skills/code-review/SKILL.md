---
name: code-review
description: Review StoryOnMobile changes for functional regressions, unnecessary complexity, mobile performance and Guildboard design consistency. Use for a requested review, audit or pre-merge check.
---

# Code review

## Objective

Identify concrete risks to users and maintainers, then recommend the smallest readable correction that preserves intended behavior.

## Activation conditions

Use when asked to review a diff, pull request, file or feature. Keep review-only requests read-only. Apply fixes only when the user also requests changes.

## Implementation rules

- Read root `AGENTS.md` and identify the review scope and baseline. Verify SDK-sensitive claims using its documentation process. Separate regressions from pre-existing issues.
- Prioritize crashes, incorrect state, lost data, broken navigation and inaccessible controls. Trace actual callers from `index.js` and `App.js` before treating a file as live.
- Check JavaScript and JSX conventions, native `StyleSheet`, `src/theme.js` and reuse of `src/components/`. Compare visual changes with `mobile.html` and check shared component consumers.
- Apply DRY, KISS and YAGNI to repeated logic, unused imports and variables, extra files, dependencies and abstractions. Recommend deletion or reuse when it simplifies the code without sacrificing readability.
- Inspect render work, list keys, effect cleanup and gesture handling. Separate a measured slowdown from a hypothesis that needs profiling.

## Workflow

1. Read the requested diff or files with surrounding definitions and callers. Identify the user action and expected result for each material change.
2. Trace affected flows. For example, follow a quest toggle through `TaskRow`, `QuestsPanel`, `App.js` and `StatsRow`. Check undo, repeated taps, totals and toast feedback.
3. Run applicable focused checks and the root lint and typecheck commands without auto-fixing. Identify untested platforms and distinguish existing diagnostics from new ones.
4. Lead with findings ordered by severity. Give a file and line, trigger, user impact and minimal remedy for each. Group repeated symptoms by cause. If none are substantiated, say so and report remaining test gaps.

## Prohibited practices

- Do not silently rewrite code, install packages, reformat unrelated files or change the architecture during review.
- Do not label personal preferences as defects, prescribe blanket memoization or trade clear code for fewer lines.
- Do not claim runtime, device or visual verification from static inspection alone.

## Validation checklist

- [ ] Each finding is in scope, reproducible or supported by a concrete execution path, and tied to a location.
- [ ] Relevant Android and iOS behavior, Guildboard parity and shared component effects were considered.
- [ ] Proposed fixes preserve functionality and avoid speculative abstractions or dependencies.
- [ ] The report separates findings, checks, limitations and any explicitly requested fixes.
