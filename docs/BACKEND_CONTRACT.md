# StoryOnMobile API contract

The reference is the shared StoryOn Rust router and its handlers at commit `838d2f0`. The mobile app connects directly to that server. Development builds with no API origin use a temporary in-memory preview. Preview changes are never uploaded.

## Configuration and session

- Set `EXPO_PUBLIC_API_ORIGIN` to a device-reachable server origin without credentials, a path, query or fragment. The client appends `/api/v1`. Use HTTPS for deployed servers. Restart Expo after changing the setting and set the correct value when creating release bundles.
- `src/workspace/session.js` creates the API client, account service and workspace service. An invalid origin or a missing release origin shows configuration help. The placeholder in `.env.example` is not a deployment.
- `src/services/api/client.js` sends JSON with cookie credentials. Responses are plain resources or arrays. HTTP 204 maps to null. HTTP errors retain status codes. The app leaves the HttpOnly session cookie to the networking stack.
- Startup restores `GET /auth/me`. After registration or login, the returned account ID must match the restored identity before the app loads workspace records. The app clears the session on logout or a session-expiry response. It never stores passwords or copies cookies into application storage.
- The current Google flow redirects through a browser. Native sign-in stays disabled until the server provides a compatible callback and session handoff.

## Reads and writes

The authenticated workspace loads projects, work items, members, cycles, modules, pages, milestones, initiatives, notifications and analytics. Home refreshes these records on demand. A failed manual refresh retains the last loaded view unless the session expired. Changes made elsewhere require a refresh.

The client sends a resource-specific mutation and reloads server data after success. Comments and subtasks load on item entry and refresh after changes to an open item. A failed refresh after a confirmed write prompts a reload. The client does not replay the mutation.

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

See [endpoint coverage](ENDPOINT_COVERAGE.md) for the operation inventory.
