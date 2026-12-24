---
name: performance-optimization
description: Diagnose and reduce slow rendering, scrolling, transitions, startup, memory use or bundle weight in StoryOnMobile when a specific performance concern is raised.
---

# Performance optimization

## Objective

Improve the affected interaction or resource cost while preserving Guildboard's appearance, behavior and accessibility. Prefer a small, measurable fix.

## Activation conditions

Use for reported lag, dropped frames, slow first display, repeated renders, growing memory, oversized assets or dependency cost. Apply to a specific flow or requested performance audit.

## Implementation rules

- Follow root `AGENTS.md` for SDK-specific profiling and native capabilities. Use existing tools and JavaScript or JSX. Match the device, build mode, dataset and gesture across comparisons.
- Trace state changes before adding memoization. In `App.js`, a quest toggle updates tasks and feedback. Check whether unrelated calendar or timeline work is significant. Preserve unchanged item identities and stable IDs when updating rows.
- Keep the bounded dashboard simple. If data grows enough to justify virtualization, choose one vertical scroll owner and preserve section jumps. Keep the horizontal `TimelinePanel` gesture independent.
- Inspect `Drawer` and `Toast` for repeated animation setup, overlapping timers and updates after dismissal. Preserve native-driven opacity and transform animations where supported and the toast `tick` for identical messages.
- For startup or size issues, inspect font loading in `App.js`, imported assets and actual package usage. Verify cost before changing the Guildboard fonts or replacing an existing native capability.

## Workflow

1. Reproduce a concrete sequence, such as scrolling past the timeline while toggling quests or opening and closing the drawer rapidly. Record a baseline relevant to the symptom, such as frame time, render duration, first usable screen or bundle size.
2. Distinguish JavaScript work, layout or drawing cost, data latency and asset loading. Use a representative release build for user-visible timing when available. Identify the most expensive confirmed cause.
3. Change one cause at a time. Remove redundant work, narrow a state update or simplify the affected render path. Keep caching or memoization only when it helps.
4. Repeat the same sequence and report before and after results, tradeoffs and root checks. If profiling is unavailable, label the diagnosis as tentative and give a reproducible measurement plan.

## Prohibited practices

- Do not add list, animation, caching or state libraries by default, or wrap every component and callback in memoization.
- Do not nest same-axis virtualized lists inside the dashboard scroll view, update React state every frame or use unstable keys to force refreshes.
- Do not claim a speedup from code size alone or remove artwork, feedback or accessibility features to improve a benchmark.

## Validation checklist

- [ ] Evidence connects the symptom to the changed code. Measurements and unverified assumptions are clearly distinguished.
- [ ] Scrolling, timeline swipes, section jumps and affected transitions remain responsive and accurate.
- [ ] Repeated interactions preserve state, clear obsolete work and show no new visual glitches.
- [ ] Platform coverage, root checks and any bundle or memory tradeoffs are reported.
