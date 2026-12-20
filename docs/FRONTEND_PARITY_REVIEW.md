# Frontend parity review

This implementation covers the requested six groups and all 35 menu destinations. It was compared with the sibling StoryOn website sources and the supplied feature checklist. This is functional frontend coverage, not a claim of verified pixel-for-pixel or live-service parity.

| Area | Implemented behavior |
| --- | --- |
| Stability | Route-driven form/list/calendar reset; latest-snapshot commits; collision-safe local IDs; drawer navigation after close; saved-view deletion and item subtask, attachment and relation removal. |
| Reporting | Persisted creation/status events, daily trends, unique-item velocity, first-completion lead time, and Monday-based UTC effort totals by week/item/project. Unknown legacy timestamps are excluded and disclosed. |
| Work and knowledge | Unified search/navigation/quick-create commands, work grouping, Markdown toolbar and native rendering, definition-driven custom fields, linked-project initiative rollups. |
| Transfers and audit | Sample import labels mapping and totals; actual JSON/CSV/Excel-compatible XML file sharing; transfer history; date/category audit filters. Import execution remains a preview. |
| Administration | Local publishing reader, reserved public URL/copy, navigation/comment settings; Desk intake/requester/SLA previews; security recommendations; Google sign-in preview. |
| AI lab | Navigation and route, assistance/memory/agents/applets configuration, context/approval controls. No model requests are sent. |

## Validation

Final results: **43 tests passed**, lint passed, typecheck passed, Expo dependency compatibility passed, Android/iOS production exports passed, and `git diff --check` passed.

- Node tests cover persistence/migration, failed writes, mutation history, analytics, effort, field validation, relationships, search/grouping, Markdown, transfer formats, audit filters and API contracts.
- Mocked native render smoke tests cover every destination, every shared editor kind, alternate panels and empty collections. These tests do not validate native layout or gestures.
- ESLint and JavaScript typechecking cover the source tree.
- Expo dependency compatibility and Android/iOS production exports are checked separately.

The production dependency audit reported 23 moderate affected package entries, propagated through Expo dependencies from minimatch advisories, with no automatic fix available. It reported no high or critical entries. This remains a dependency maintenance issue; SDK dependencies were not forcibly upgraded outside Expo's compatible versions.

## Device acceptance checks

1. Change project/view/day/connection route parameters while revisiting screens; verify the displayed selection and form match the route.
2. Open and close the drawer, navigate during closing, use hardware back, and check keyboard/large-text scrolling.
3. Create an item, change its status, save worklogs, restart, and verify analytics and weekly totals persist.
4. Edit custom fields, link initiative projects, remove item links and delete a saved view; verify persistence after restart.
5. Format a page, use its reader, toggle comments/navigation and copy its placeholder URL.
6. Share JSON, CSV and Excel XML on Android/iOS; open each file in a suitable viewer. Native sharing reports only that the share sheet opened, not successful delivery.

No physical-device walkthrough was available in this session. Clipboard, native share sheets, animation timing and accessibility layout need those checks. Excel export is SpreadsheetML XML, not XLSX.

## Backend handoff

See [BACKEND_CONTRACT.md](BACKEND_CONTRACT.md) for the endpoint catalogue and optional service adapter. The app defaults to local persistence. Proposed routes need server agreement and implementation; authentication, imports, public hosting, requester identity, SLA enforcement and AI execution are not live. Publishing uses reserved `.example` URLs. Attachments remain filename references rather than uploaded files.

Schema 4 retains earlier records and creates migration backups before overwriting older snapshots. Restoring a whole backup would discard edits made after that backup; use a compatible reader or a field-preserving migration when reverting code.
