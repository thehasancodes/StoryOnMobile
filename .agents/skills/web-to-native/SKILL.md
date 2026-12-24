---
name: web-to-native
description: Port a Guildboard website section or interaction from mobile.html or a supplied web reference to native StoryOnMobile UI and verify visual and behavioral parity.
---

# Web to native

## Objective

Preserve Guildboard's wording, visual hierarchy and interaction outcomes while adapting the website to touch, mobile layout and assistive technology.

## Activation conditions

Use when a request names a web page, HTML, CSS, screenshot or website behavior as the source for a mobile feature, or asks to resolve a web and mobile mismatch.

## Implementation rules

- Follow root `AGENTS.md` for SDK verification and navigation. Use the supplied design for the requested scope and root `mobile.html` for existing Guildboard details. Read its markup, styles and event handlers together.
- Match the web section to the component mounted by `App.js`. Campaigns use `CampaignsPanel`, quests use `QuestsPanel` and `TaskRow`, and the roadmap uses `TimelinePanel`. Extend that path before creating anything.
- Translate document structure into native views and text, clicks into accessible press actions, and form fields into labeled native inputs. Map DOM mutations to state and callbacks in JavaScript and JSX.
- Translate CSS layout into flexible native `StyleSheet` rules using `src/theme.js`, `NeoBox` and `Panel`. Keep the dashboard vertically scrollable and the branching SVG timeline horizontally explorable with the existing SVG components.
- Match the purpose of each action. A demo toast, a section jump and a new route have different outcomes. Preserve the reference behavior unless the request changes it.

## Workflow

1. Identify the section's content, order, default state, actions and visible results. Compare these against the running component and `src/data.js` before editing.
2. Implement only the missing behavior or presentation. Reuse existing handlers, assets and data. Adapt hover and keyboard-only cues to visible touch feedback and accessibility states.
3. Compare web and native at comparable widths and with the same data. Check both initial and changed states. For quests, compare the checkmark, title, totals and toast after completion and undo.
4. Run the root checks. Report deliberate platform adaptations and any comparison that could only be made from source.

## Prohibited practices

- Do not embed the website in a WebView, copy browser scripts or CSS into the app, or depend on DOM APIs.
- Do not duplicate the demo dataset, recreate the whole page for one section or change the web reference to hide a mismatch.
- Do not force desktop dimensions, hover-only actions or new screens for placeholder links.

## Validation checklist

- [ ] Section order, Guildboard copy, icons, type, colors and emphasis match the chosen reference.
- [ ] Tap, selection, cancellation and repeated actions produce the expected visible state.
- [ ] Small screens, larger text, touch targets and screen-reader labels are usable on Android and iOS.
- [ ] Nested gestures, keyboard and safe areas leave controls reachable. Parity gaps and root check results are documented.
