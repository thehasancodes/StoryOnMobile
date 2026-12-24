---
name: react-native-development
description: Build or fix StoryOnMobile screens, components, state and interactions in JavaScript and JSX when implementing native Guildboard features.
---

# React Native development

## Objective

Deliver the requested Guildboard behavior with the smallest readable change that works on Android and iOS.

## Activation conditions

Use for native feature work, interaction bugs, screen composition and navigation changes. For a visual adjustment alone, use `ui-styling`. For a port from the website, start with `web-to-native`.

## Implementation rules

- Read the root `AGENTS.md` and follow its SDK documentation, dependency and routing rules. Trace the live entry point before choosing a file. Currently `index.js` registers `App.js`, which composes the dashboard from `src/components/`.
- Write JavaScript and JSX only. Prefer native controls, existing components and the installed Expo capabilities. Use native `StyleSheet` and `src/theme.js` for visual changes.
- Keep state with its nearest owner. For example, `CalendarPanel` owns its selected date, while tasks feed both `QuestsPanel` and `StatsRow` through `App.js`. Derive counts from the same records and update them immutably by ID.
- Apply DRY, KISS and YAGNI. Reuse an existing component or hook before extracting one. Keep one-off logic local unless separation makes an actual interaction easier to follow or test.
- Distinguish scrolling to a dashboard section from opening a screen. Preserve measured section offsets for in-page jumps. For new routes follow the root Expo Router policy using JSX layouts. Check the entry point and installed packages first. If Router setup is missing, identify that prerequisite and keep migration separate from unrelated work.

## Workflow

1. Trace the action from the control through its callback to the state owner and every affected view.
2. Implement the smallest complete interaction, including dismissal, repeated taps and relevant failure states. Keep effects for external synchronization and clean up timers or subscriptions.
3. Exercise the changed flow and its nearest unaffected neighbor. For example, toggle a quest, undo it and confirm the selected calendar date persists.
4. Run the root validation commands and report any checks that could not run.

## Prohibited practices

- Do not introduce TypeScript, a second navigation system, speculative providers, global stores or unused files.
- Do not edit a disconnected screen to change the live dashboard, duplicate derived state or compress logic into unreadable expressions.
- Do not install a dependency for behavior already covered by native or existing project capabilities.

## Validation checklist

- [ ] The live entry point reaches the change and each action updates all affected views once.
- [ ] Relevant back, dismissal, keyboard, safe-area and accessibility behavior works on both platforms.
- [ ] Scrolling and transitions stay responsive, and existing Guildboard styling is intact.
- [ ] The diff contains only needed JavaScript, JSX and related changes. Lint and typecheck results are recorded.
