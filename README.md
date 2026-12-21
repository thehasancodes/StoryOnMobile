# StoryOnMobile

Expo SDK 58 / React Native frontend aligned with the **current StoryOn application**, rather than the older APPLICATION_SPEC.md wishlist. The guild styling and mobile navigation are retained.

## Run

```sh
npm install
npm start
```

The app starts in a clearly labelled local preview workspace. Account sign-in/registration is a frontend preview; it sends no credentials and stores no passwords. Sign out returns to the account form. Changes to workspace records persist on the device through AsyncStorage.

## Included

Home, Projects, Work items, Board, Cycles, Modules, Calendar, Milestones, Initiatives, Pages, Analytics, Team, Notifications and Account. Search is a utility route.

- Create projects and work items; search/filter/group work; move board cards; edit descriptions; add comments and subtasks; toggle subtasks; delete items with confirmation.
- Create cycles (including Paused), modules, milestones and initiatives with the corresponding StoryOn form fields. Create/read/edit pages.
- View work-item deadlines and project analytics; add members by account email and role; remove members with confirmation; mark notifications read.
- Account profile, sign-in and registration forms. Google sign-in remains disabled until a native session/OAuth integration is supplied. Password reset is unavailable, matching StoryOn.

Removed 21 older destinations, their screen implementations and shortcuts, publishing previews, attachment controls, editable relations, custom-field/release inputs, project archive/edit actions and unsupported planning editors. Legacy stored collections and migration utilities remain for data compatibility; they are not exposed in the app.

## Backend handoff

See [BACKEND_CONTRACT.md](docs/BACKEND_CONTRACT.md). The app makes no live backend requests by default. The transport, actual endpoint catalogue, payload/response mappings, account service and resource service are ready for the later integration. No backend code was changed.

`WorkspaceProvider` accepts a workspace service (`loadWorkspace`, `commit`) and an account service. The default implementations are local. Live integration must coordinate authenticated sessions, workspace loading, detail reads and resource mutations through these boundaries; the removed speculative bootstrap/changes endpoints must not be used.

## Validation

```sh
npm run lint
npm run typecheck
npm test
npx expo export --platform android --platform ios --output-dir dist-parity
```

Tests cover route availability, empty states, removed features, editor validation, persistence, mutations and mocked StoryOn contracts. Native gesture/layout validation on an Android/iOS device remains a manual check. [Parity notes](docs/FRONTEND_PARITY_REVIEW.md) explain the reference scope.
