# StoryOnMobile

Expo SDK 58 and React Native client for the shared StoryOn REST API. Android and iOS use the same accounts, workspace records and permissions as the web client. There is no mobile server, local sign-in or offline write queue.

## Temporary Expo Go preview

Leave `EXPO_PUBLIC_API_ORIGIN` unset and run `npm start` to open the sample workspace in development. Changes stay in memory and reset on a full reload. The preview never contacts StoryOn. Set the API origin and restart Expo to switch back to live data.

## Where to make changes

| Folder | What belongs here |
| --- | --- |
| [src/app](src/app) | Expo Router routes and the root layout. `[workspaceSection].js` maps drawer destinations to screens. |
| [src/screens](src/screens) | Work and board screens in `work/`, planning views in `planning/`, and team, account and notifications in `management/`. |
| [src/components](src/components) | Reusable controls in `common/`, the drawer and header in `layout/`, and panels grouped by dashboard, editor, planning and work. |
| [src/navigation](src/navigation) | Drawer destinations in `menu.js` and navigation actions in `navigation.js`. |
| [src/workspace](src/workspace) | The workspace provider, session handling, shared calculations and hooks. |
| [src/services/api](src/services/api) | The StoryOn HTTP client, endpoints, account calls, resource mappings and remote workspace. |
| [src/services/preview](src/services/preview) | Temporary sample records, local IDs, in-memory edits and preview messages. |
| [src/utils](src/utils) | Editor rules, dates, Markdown, search, grouping and board drop calculations. |
| [src/styles](src/styles) and [assets/icons](assets/icons) | Theme, styles and application icons. |
| [tests](tests) | API, component, utility and preview checks. Shared examples live in `fixtures/` and retired features in `legacy/`. |

Keep a small control used by one screen beside its owner. Extract shared UI into the closest component folder. Keep the preview import in [Workspace.js](src/workspace/Workspace.js) so release bundles can omit the sample workspace.

## Connect to StoryOn

1. Install the project dependencies with `npm ci`.
2. Copy `.env.example` to `.env.local`. Replace the example with the origin of the StoryOn API accessible from the device. Use HTTPS for deployed servers. Omit the `/api/v1` suffix.
3. Start or restart Expo with `npm start`. Sign in with a StoryOn account. Tap **Refresh** on Home to load changes made elsewhere.

```dotenv
EXPO_PUBLIC_API_ORIGIN=https://your-storyon-api.example
```

The example is a placeholder. On a physical phone, localhost points to the phone. A server bound to the computer's loopback address needs a device-reachable development URL. Only the public origin belongs in the app environment. Keep database credentials and OAuth secrets on the server.

Release builds require a valid origin. Invalid settings show setup instructions in every build. On a load failure, **Check API connection** calls `GET /api/v1/health`. A healthy result confirms API and database reachability. Session cookies must also work on the target device.

## Retire the temporary preview

Setting the API origin is enough to use live data. After the [device checks](docs/FRONTEND_PARITY_REVIEW.md#device-acceptance) pass, the preview can be removed permanently.

1. In [Workspace.js](src/workspace/Workspace.js), replace the development-only selection with `const configured = configureWorkspace(apiOrigin);`. Remove the preview message and context fallbacks.
2. Remove `src/services/preview/` and `tests/preview/`. Keep `tests/fixtures/` and `tests/legacy/`, which run independently.
3. Remove the optional preview banner in Home, the preview sign-in action in Settings and the sample member hints in Team. Keep the Markdown preview and the page content field named `preview`.
4. Update the startup test in [render.test.cjs](tests/components/render.test.cjs) to expect the connection screen when the origin is missing in development. Run the checks below and verify sign-in on both platforms.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npx expo export --platform android --platform ios --output-dir dist-parity
```

See [the API contract](docs/BACKEND_CONTRACT.md), [endpoint coverage](docs/ENDPOINT_COVERAGE.md) and [mobile parity and device checks](docs/FRONTEND_PARITY_REVIEW.md). Review the multi-workspace limitation before testing administrative writes.
