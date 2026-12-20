# StoryOnMobile

StoryOnMobile is the Android and iOS app for **Guildboard**, a project workspace where campaigns are projects and quests are work items. It uses React Native 0.88.2, Expo SDK 58, Expo Router and JavaScript with JSX.

## Run the app

Use npm and a supported Node.js release, such as Node 22.13+ in the 22.x line or Node 24.3+ in the 24.x line. In a fresh checkout, run the following from the project root.

```sh
npm ci
npm start
```

Scan the QR code with an SDK-compatible Expo Go client or open the project in a development build. Use `npm run android` for an Android emulator or `npm run ios` for the iOS Simulator on macOS. If Metro still points to the former root entry, stop it and run `npx expo start --clear`.

## Try a complete workflow

1. Open **Projects** in the drawer. Tap **New project** and give the project a unique key, such as `DOC`.
2. Open the project and choose **Add item**. Enter a title and a deadline in `YYYY-MM-DD` format.
3. Open **Board**, tap the new card and select **In Progress**. Add a subtask under **Overview** or a comment under **Discussion**.
4. Find the item on **Calendar** by selecting its deadline. Mark it **Done** and check the updated totals on **Home**.
5. Restart the app and reopen the item to verify local persistence.

## Current capabilities

### Frontend parity additions

All 35 navigation destinations are available, including AI lab. The remaining frontend checklist now includes route resync, safe local saves, unlink/delete controls, timestamp-based analytics, weekly worklogs, unified search/navigation/creation, work grouping, Markdown pages, custom values and initiative project rollups.

Imports provide sample mapping validation and review totals. Exports create JSON, CSV or Excel-compatible SpreadsheetML (`.xml`) files with local transfer history. Audit filters support dates and categories. Publishing and Desk include local previews and settings; Google sign-in and AI execution remain explicitly marked previews.

Schema version 4 adds independent item-event and transfer collections and records when history tracking began. It preserves existing records and backs up older snapshots at `guildboard:demo:before-parity-v4`. Unknown historical timestamps remain unknown. The older migration notes below describe the earlier upgrades, not the current schema.

See the [frontend review and device checklist](docs/FRONTEND_PARITY_REVIEW.md). Existing native development builds need rebuilding after the new Expo clipboard, file-system and sharing modules are installed.

### Planning dates and timeline trial

- Edit **Cycles** or **Modules** to enter start/end dates as `YYYY-MM-DD`. Enter both or leave both blank. Releases and milestones have one target date.
- **Cycles** and Home show days until start, days remaining, ends today, or ended. Completed cycles keep their completed state.
- **Roadmap** shows modules, milestones and releases on one scrollable date axis. **Releases → Timeline** shows release dates. Undated records remain listed for editing.
- **Calendar** marks work-item deadlines, every day of cycle ranges, milestone targets and releases. Select a date to open its items or edit its planning records.
- **Milestones → Completed** lists completed records, newest known completion first. Completing a milestone at 100% records the time; lowering progress returns it to Active. Older completed records show that their completion date was not recorded.

Schema version 3 retains previous `dates`/`date` text and backs up the pre-upgrade snapshot at `guildboard:demo:before-dates-v3`. Only unambiguous dates containing a year are converted automatically. Existing yearless ranges need confirmation in the editor; they stay visible without appearing at guessed positions on the timeline. Fresh demo workspaces include explicitly dated sample records.

When reverting the dates trial, retain a reader that accepts schema version 3 or migrate the version marker back to 2 while keeping record fields. Restoring the full backup instead would discard subsequent edits.

### Board and planning trial

- On **Board**, use a card's **Move** button, then select a status. Cancel closes the choices without changing the item.
- Open a work item, choose **Edit**, and assign a **Cycle**, **Module**, or **Release**. Choose **Unassigned** to remove a link.
- Open **Cycles**, **Modules**, or **Releases** to see linked items and calculated completion. Home and Roadmap use the same calculation. Existing records start with no links, so their calculated progress starts at zero.
- Complete or reopen a linked item, then restart the app to check that its status and links remain saved.

The original board trial introduced schema version 2 and a snapshot backup at `guildboard:demo:before-planning-v2`. Upgrading from version 1 still keeps that backup before migrating to the current schema. Existing fields are retained. Restoring a backup is a separate action and would discard edits made after migration.

| Area | What you can do |
| --- | --- |
| Work | Create, edit and archive projects. Manage quests, priorities, assignments, subtasks, comments, related items and saved filters. |
| Planning | Browse the board, calendar and roadmap. Maintain cycles, modules, releases, milestones and initiatives. |
| Team and knowledge | Manage a local member list, edit wiki pages, read demo notifications and review recent changes. |
| Reporting | Track time, view progress and share work items as JSON or a project summary as CSV. |
| Administration | Explore workspace settings, service requests, integration settings, roles, workflows and automation rules. |

**Data stays on this device unless you share it.** The app saves one demo workspace in AsyncStorage. Sign-in, invitations, imports, publishing, external connections and server-side rules are previews. The attachment picker saves file names only. Use sample data and credentials.

## Where to make changes

| Change | Start here |
| --- | --- |
| Home content and order | [Dashboard](src/app/index.js) |
| Navigation and routes | [Menu and helpers](src/navigation.js), [section mapping](src/app/%5Bsection%5D.js) and [root layout](src/app/_layout.js) |
| Work item details and forms | [Item screen](src/app/item/%5Bid%5D.js) and [shared editor](src/app/edit/%5Bkind%5D.js) |
| Form fields, defaults and validation | [Editor rules](src/editor.js) |
| Planning record cards and timelines | [Planning record](src/components/PlanningRecord.js) and [timeline](src/components/PlanningTimeline.js) |
| Feature behavior and shared UI | [Screens](src/screens/) and [components](src/components/) |
| Colors and typography | [Theme](src/styles/theme.js) |
| Layout and styling | [Dashboard cards](src/styles/dashboard.js), [navigation and panels](src/styles/shell.js) and [shared controls](src/styles/ui.js) |
| Initial records and calculations | [Demo data](src/data.js) and [workspace model](src/model.js) |
| Loading and saving | [Workspace provider](src/Workspace.js) and [storage service](src/services/workspace.js) |

The app uses native `StyleSheet` rules in `src/styles/`. Search there for the component name. The standalone `mobile.html` is an older design reference outside the app bundle.

## Connecting a backend

The [backend contract](docs/BACKEND_CONTRACT.md) documents the executable endpoint catalogue, proposed extensions, authentication boundary, revision/conflict handling and server responsibilities. `src/services/backend.js` supplies the client and an optional workspace-service adapter; `WorkspaceProvider` accepts that service through injection. Local storage remains the default. No server endpoints have been deployed.

The current storage key is `guildboard:demo:v1`. Seed changes affect new workspaces. Migrate existing snapshots when changing the data shape.

- Keep the screen-facing `loadWorkspace()` and `commit(data, change)` functions in [the workspace service](src/services/workspace.js). Both return a workspace after success.
- [The API helper](src/services/api.js) accepts an origin, path and request options. It prefixes paths with `/api/v1`, preserves JSON response metadata and exposes error status and codes. The demo uses local storage exclusively.
- Before enabling live writes, confirm authentication, workspace permissions, ID and date mappings, pagination, conflict handling and retry rules with the backend. Keep credentials out of the demo store.

## Checks

| Command | What it checks |
| --- | --- |
| `npm run lint` | Expo ESLint rules |
| `npm run typecheck` | JavaScript in `src/` using `jsconfig.json` |
| `npm test` | Workspace logic and mocked API responses using Node’s test runner |
| `npx expo export --platform android --platform ios` | Production JavaScript bundles and assets for both platforms |

Check keyboard handling, back navigation, scrolling and larger text on a device as well. See the [Expo Router guide](https://docs.expo.dev/router/basics/navigation/) for navigation details.
