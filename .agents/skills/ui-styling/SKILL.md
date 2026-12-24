---
name: ui-styling
description: Style StoryOnMobile components, repair responsive layouts and maintain the Guildboard theme, typography, hard shadows and accessible interaction states.
---

# Guildboard UI styling

## Objective

Keep the native dashboard visually consistent with Guildboard across screen sizes without adding a styling dependency or duplicating the theme.

## Activation conditions

Use for colors, typography, spacing, card construction, responsive layout, visual states and design consistency in existing or new native UI.

## Implementation rules

- Follow root `AGENTS.md` for version-sensitive styling APIs. Compare the corresponding section in `mobile.html` with the closest rendered native component.
- Use `colors` and `fonts` from `src/theme.js` for the dashboard. Keep canvas and paper surfaces, dark ink outlines, muted secondary text and purposeful mint, green, gold, purple and coral accents. Preserve existing status meanings.
- Use `fonts.title` (MedievalSharp) for display headings and the loaded Fredoka weights for body text, labels and actions. Match the neighboring component's type scale and line height.
- Use `Panel` for titled sections and `IconButton` for labeled icon actions. In `NeoBox`, put outer sizing and margins in `style`, inner spacing in `contentStyle`. Leave room for the hard offset shadow and pressed movement.
- Use React Native `StyleSheet.create` in the component's JavaScript or JSX file. Compose named styles for variants and keep only runtime values dynamic. Add genuinely shared values to the central theme and keep one-off layout rules local.

## Workflow

1. Inspect the component, its parent constraints and shared primitives. Determine whether the issue affects one caller or every use of a shared style.
2. Adjust the narrowest owner. Prefer flexible widths, wrapping and content-driven heights. Account for insets and keyboard space at the container that owns them.
3. Compare with the web reference at phone width, then check larger text, long labels and tablet width. Recheck other consumers after a shared change.
4. Run the root checks and report visual checks performed and any unavailable devices.

## Prohibited practices

- Do not extend `src/constants/colors.js` into a parallel Guildboard palette, scatter repeated hex values or load a second font set.
- Do not introduce CSS, utility-class frameworks, CSS-in-JS libraries or a replacement card system.
- Do not replace the solid shadow with generic elevation, clip content to fit one device, disable font scaling or rely on color alone for state.

## Validation checklist

- [ ] Shared colors, loaded font weights, outlines, corner radii and shadows match adjacent Guildboard UI.
- [ ] Titles, actions, badges and inputs remain readable without overlap or clipped shadows.
- [ ] Pressed, selected, disabled and error states are distinguishable where applicable.
- [ ] Touch targets and labels remain usable on both platforms. Shared consumers and root check results have been reviewed.
