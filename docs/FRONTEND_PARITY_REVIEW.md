# StoryOn mobile parity review

Reference commit `838d2f0` in StoryOn includes 14 destinations. Mobile exposes Home, Projects, Work items, Board, Cycles, Modules, Calendar, Milestones, Initiatives, Pages, Analytics, Team, Notifications and Account. Search is a utility route.

## Shared behavior

- Home shows active and completed work, cycle progress, projects, recent work, immediate quests and a three-member preview. Latest activity follows the server's newest work items. The API supplies no activity log.
- Project and work-item deletion require confirmation and an active owner/admin membership. Member administration uses the same role check. The backend remains the authority for all mutations.
- Board cards support touch dragging and a Move control. Hold a drag near the left or right edge to scroll between columns. Releasing outside a column cancels the move.
- The calendar combines selected-day deadlines with the next five open deadlines. Cycles use the explicitly Current record and server totals. The app only lists cycle scope when item links are available.
- Work-item rows show labels, type and project details. Discussion shows a count. Project, member and initiative cards include the server's counts.
- Settings for unpublished product ideas such as releases, automations, integrations, time tracking and publishing have no routes.

## Mobile additions

The mobile app retains project filtering, work grouping, extended search, dashboard quest completion, calendar markers, a Markdown editor and notification filters. Cycle editing, member role editing, page deletion and additional work-item edits use existing server operations. Legacy preview fixtures and migration utilities remain for regression tests. Development builds open an in-memory preview when the API origin is unset. Connection failures never switch a live workspace to demo data.

## Device acceptance

1. Confirm the configured origin is reachable. Sign in and restart the app to verify native cookie persistence. Test sign-out from Account and the drawer, then sign in as a different account.
2. Use a disposable single-workspace test account. Compare server totals and project cards to web, then verify a change in each direction using Home refresh.
3. Check Move, dragging, edge scrolling, cancelled drops, large text, screen-reader controls and small screens on both Android and iOS.
4. Verify owner/admin and member/viewer controls. Test deletion cancellation, a rejected request, and confirmed deletion only with disposable records. See [the multi-workspace limitation](BACKEND_CONTRACT.md#server-limitations).
5. Test a session expiry, a failed refresh, lost connectivity during sign-in and a failed read following a successful write. Confirm retries do not duplicate records.

Node tests use simulated API responses and lightweight native render mocks. Native exports verify bundling. Physical-device and live-server checks remain separate.
