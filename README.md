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

### Board and planning trial

- On **Board**, use a card's **Move** button, then select a status. Cancel closes the choices without changing the item.
- Open a work item, choose **Edit**, and assign a **Cycle**, **Module**, or **Release**. Choose **Unassigned** to remove a link.
- Open **Cycles**, **Modules**, or **Releases** to see linked items and calculated completion. Home and Roadmap use the same calculation. Existing records start with no links, so their calculated progress starts at zero.
- Complete or reopen a linked item, then restart the app to check that its status and links remain saved.

The first load upgrades the snapshot to schema version 2 and keeps the original snapshot at `guildboard:demo:before-planning-v2`. Existing fields are retained for compatibility with the earlier code. Reverting this trial's code does not require clearing app storage. Restoring the backup is a separate action and would discard edits made after migration.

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
| Feature behavior and shared UI | [Screens](src/screens/) and [components](src/components/) |
| Colors and typography | [Theme](src/styles/theme.js) |
| Layout and styling | [Dashboard cards](src/styles/dashboard.js), [navigation and panels](src/styles/shell.js) and [shared controls](src/styles/ui.js) |
| Initial records and calculations | [Demo data](src/data.js) and [workspace model](src/model.js) |
| Loading and saving | [Workspace provider](src/Workspace.js) and [storage service](src/services/workspace.js) |

The app uses native `StyleSheet` rules in `src/styles/`. Search there for the component name. The standalone `mobile.html` is an older design reference outside the app bundle.

## Connecting a backend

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
