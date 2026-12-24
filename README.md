# StoryOnMobile

Expo SDK 58 and React Native client for the shared StoryOn REST API. Android and iOS use the same accounts, workspace records and permissions as the web client. There is no mobile server, local sign-in or offline write queue.

## Where to make changes

| Folder | What belongs here |
| --- | --- |
| [src/app](src/app) | Expo Router routes and the root layout. [workspaceSection.js](src/app/workspaceSection.js) maps drawer destinations to screens. |
| [src/screens](src/screens) | Work and board screens in `work/`, planning views in `planning/`, and team, account and notifications in `management/`. |
| [src/components](src/components) | Reusable controls in `common/`, the drawer and header in `layout/`, and panels grouped by dashboard, editor, planning and work. |
| [src/navigation](src/navigation) | Drawer destinations in `menu.js` and navigation actions in `navigation.js`. |
| [src/workspace](src/workspace) | The workspace provider, session handling, shared calculations and hooks. |
| [src/services/api](src/services/api) | The StoryOn HTTP client, endpoints, account calls, resource mappings and remote workspace. |
| [src/utils](src/utils) | Editor rules, dates, Markdown, search, grouping and board drop calculations. |
| [src/styles](src/styles) and [assets/icons](assets/icons) | Theme, styles and application icons. |
| [tests](tests) | API, component, and utility checks. Shared examples live in `fixtures/` and retired features in `legacy/`. |

Keep a small control used by one screen beside its owner. Extract shared UI into the closest component folder.

The [record editor](src/app/edit/createOrEditRecord.js), [work item details](src/app/item/workItemDetails.js) and [wiki page details](src/app/page/wikiPageDetails.js) read their selections from URL search parameters. For example, `/item/workItemDetails?itemId=WEB-142` opens work item WEB-142. The rewrites in [app.json](app.json) use the former filenames including `.js` to keep links such as `/item/WEB-142` working without matching the new paths.

## Connect to StoryOn

1. Install the project dependencies with `npm ci`.
2. Copy `.env.example` to `.env.local`. Replace the example with the origin of the StoryOn API accessible from the device. Release builds require HTTPS and reject reserved example and development hosts. Omit the `/api/v1` suffix.
3. Start or restart Expo with `npm start`. Sign in with a StoryOn account. Tap **Refresh** on Home to load changes made elsewhere.

```dotenv
EXPO_PUBLIC_API_ORIGIN=https://your-storyon-api.example
```

The example is a placeholder. On a physical phone, localhost points to the phone. A server bound to the computer's loopback address needs a device-reachable development URL. Only the public origin belongs in the app environment. Keep database credentials and OAuth secrets on the server.

Release builds require a valid origin. Invalid settings show setup instructions in every build. On a load failure, **Check API connection** calls `GET /api/v1/health`. A healthy result confirms API and database reachability. Session cookies must also work on the target device.

## Refresh

Pull down on Home or a workspace list to refresh its data. Returning to a screen or bringing the app to the foreground refreshes data older than five minutes. There is no polling. Sign-in and editor forms do not refresh automatically. The app requires a reachable API in development too.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npx expo export --platform android --platform ios --output-dir dist-parity
```

See [the API contract](docs/BACKEND_CONTRACT.md), [endpoint catalogue](src/services/api/endpoints.js) and [device checks](OPTIMIZATION_REPORT.md). Review the multi-workspace limitation before testing administrative writes.
