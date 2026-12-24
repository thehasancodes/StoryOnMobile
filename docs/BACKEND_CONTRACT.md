# StoryOnMobile API contract

The reference is the shared StoryOn Rust router and its handlers at commit `838d2f0`. The mobile app connects directly to that server. All builds require an API origin. A missing origin displays connection instructions.

## Configuration and session

- Set `EXPO_PUBLIC_API_ORIGIN` to a device-reachable server origin without credentials, a path, query or fragment. The client appends `/api/v1`. Use HTTPS for deployed servers. Restart Expo after changing the setting and set the correct value when creating release bundles.
- `src/workspace/session.js` creates the API client, account service and workspace service. An invalid origin or a missing release origin shows configuration help. The placeholder in `.env.example` is not a deployment.
- `src/services/api/client.js` sends JSON with cookie credentials. Responses are plain resources or arrays. HTTP 204 maps to null. HTTP errors retain status codes. The app leaves the HttpOnly session cookie to the networking stack.
- Registration uses `credentials: 'omit'` because the server also returns a session cookie on account creation. The mobile app returns to Sign in with the email filled in and the password cleared. It does not load workspace data after registration.
- Startup restores an existing session with `GET /auth/me`. After explicit sign-in, the returned account ID must match the restored identity before the app loads workspace records. The app clears the session on logout or a session-expiry response. It never stores passwords or copies cookies into application storage.
- The current Google flow redirects through a browser. Native sign-in stays disabled until the server provides a compatible callback and session handoff.

## Reads and writes

The authenticated workspace loads projects, work items, members, cycles, modules, pages, milestones, initiatives, notifications and analytics. Home refreshes items, projects, members, cycles, analytics and notifications on demand. A failed manual refresh retains the last loaded view unless the session expired. Changes made elsewhere require a refresh.

Notification writes reread notifications only. Comment and subtask changes reread discussion and subtasks. Other mutations reload server collections and authoritative totals. Comments and subtasks load on item entry and refresh after changes to an open item. A failed read after a confirmed write retains the last authorized view and blocks new edits pending a read-only retry. Authorization failures clear the workspace. Uncertain writes are never replayed automatically.

| Resource | Contract |
| --- | --- |
| Project | Generate a project key, confirm deletion and reload dependent records. The server cascades deletion to work items, cycles, modules and milestones. |
| Work item | Send `project_id`, `item_type`, `assignee_id`, `cycle_id`, `module_id` and `due_date` on creation. An empty estimate maps to null. Updates use `type`. Use the dedicated status endpoint for moves. |
| Planning | Use project and member IDs. Cycle and module lists return display dates. Preserve those labels and server totals. Cycle reads omit the goal, so an untouched goal is omitted on update. |
| Page | Prefer the complete `body` over the abbreviated preview. Create with a free-text category. Updates send title and body. |
| Team | Add a registered account by email and role. Roles are admin, member and viewer. Active owner/admin controls depend on matching the authenticated ID to the member list. Owner rows cannot be removed or reassigned. |
| Analytics | Use server totals for the dashboard and project progress. The work-item list is capped at 1,000 records. |

## Server limitations

- The server returns an assignee name without an assignee ID on work-item reads. Name-based filters can include same-name members. Selections for new assignments use IDs.
- Work-item reads omit cycle and module IDs. Cycle totals are available, but membership of individual work items cannot be inferred. Display dates without years cannot support reliable countdowns.
- An existing deadline or estimate can be replaced. The current update query keeps its old value on null.
- **Multi-workspace administration needs review before rollout.** In the Rust project and workspace modules, read queries and admin queries order memberships differently. A user with multiple memberships can have a different administrative target from the displayed workspace. The mobile client cannot select the target workspace through the current API. Verify that the server resolves the active workspace consistently before exercising admin writes with those accounts.

See [the operation catalogue](../src/services/api/endpoints.js) for the operation inventory.

## Proposed server correction for A01

This is a backend change proposal. Mobile cannot enforce this boundary. No server files or deployed routes were changed.

The local read resolver in `modules/workspace.rs:207-221` selects the newest active membership. The team admin helper at 224–228 picks the oldest privileged one. The projects helper in `modules/projects/mod.rs:748-753` orders privileged memberships by role, then join date. An invitation or deletion can therefore act in a different guild. Keep multi-workspace administrative rollout blocked.

Use one transaction-scoped resolver across all handlers. Select the current membership first, with a deterministic tie break shared by read queries. Then check its role. Remove independent membership ordering from the inline project and collaboration queries. Example SQL for the privileged path inside the existing transaction follows.

```sql
SELECT workspace_id, role
FROM workspace_members
WHERE user_id = $1 AND status = 'active'
ORDER BY joined_at DESC, workspace_id
LIMIT 1 FOR UPDATE
```

Require a current membership and owner/admin role on that row. Never fall through to an older membership. Bind that exact workspace ID on each mutation and cache invalidation. Preserve owner protections. To protect against a switch since the last screen read, agree a workspace identity or version on the authenticated bootstrap and compare it with the mutation's expected workspace inside the transaction. Reject a mismatch before changing any row and require a fresh read. This contract extension needs coordination with both clients. No speculative field or header is sent today.

### Proposed backend integration tests

Use isolated transactional fixtures, identical project keys and item numbers in two workspaces, and a fresh invitee. Assert affected rows and cache targets after every handler. Run the following against the backend test harness before release.

| Test | Setup and operation | Required result |
| --- | --- | --- |
| newest_admin_only | Owner in older A and admin in newer B. List, then add, change and remove an invitee, then delete a project and item in B using independent fixtures | All reads and writes target B. A rows remain identical |
| no_privilege_fallback | Older A owner and newer B viewer. Attempt each privileged operation | Forbidden, zero changes in either workspace |
| equal_join_time | Two active memberships with equal timestamps. Repeat reads and privileged writes | Deterministic workspace ID across endpoints |
| stale_context | Change membership or revoke privilege between read and mutation | Reject stale or unauthorized context. No write to either target |
| owner_and_expiry | Attempt owner reassignment and removal, then expire session | Owner remains intact. Expired requests fail without writes |

### Native account acceptance for A08

Use two disposable staging users. On each Android and iOS release build, register and force quit before signing in. Reopen and verify Sign in with zero protected collection reads. An identity probe may return 401. Sign in explicitly, relaunch, verify the correct identity, expire the session, sign in as the other user, sign out and relaunch. Inspect Back navigation and delayed responses for data from the first user. Never log cookies. Mocked fetch tests cannot establish native Set-Cookie behavior.
