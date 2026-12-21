# StoryOnMobile backend handoff

## API runtime integration

Set `EXPO_PUBLIC_API_ORIGIN` to the server origin (without `/api/v1`) and restart Expo to enable the API workspace. Without it, the existing device preview remains available. No preview data is uploaded. See `.env.example`.

The provider restores `/auth/me`, uses registration/login/logout endpoints, clears in-memory workspace data on logout or mutation 401, and loads the nine supported resource collections plus server analytics. Comments/subtasks load when opening an item and save through their dedicated endpoints. Supported mutations refetch server state; a failed refresh after a confirmed write blocks further editing until reload, without replaying the mutation.

This integration has unit/render coverage but has not been validated against a running deployment or native cookie persistence. Google native OAuth still needs a server callback contract. The broader settings, switching, attachments, releases, integrations, automation and AI features have no server endpoints and remain unimplemented. The historical handoff below describes the earlier preview implementation; its statements that API integration is absent are superseded by this section.

## Reference and runtime

Reference: sibling StoryOn/src/App.jsx, its connected components, StoryOn/backend/API.md and backend/src/routes/mod.rs, inspected 2026-12-21. APPLICATION_SPEC.md describes a larger future product and is **not** the current contract.

This change is frontend-only. AsyncStorage remains the running workspace service. No backend requests, account creation, Google OAuth or email delivery occur in preview mode. Credentials are discarded. Legacy storage collections are retained without routes or controls so existing snapshots are not destructively migrated.

## Ready-to-use client boundaries

- `src/services/api.js`: `/api/v1`, JSON requests, plain object/array responses, 204 -> null, cookie credentials, abort signals and status-preserving errors. Mutations are not automatically retried.
- `src/services/endpoints.js`: only routes present in StoryOn's current router; no invented bootstrap, changes, refresh, reset-password, AI, Desk, export or publishing endpoints.
- `src/services/backend.js`: `createBackendClient({ origin, getHeaders })`, `call(operation, { params, body, query, signal })`. Origin must be http(s) with no path, credentials, query or fragment.
- `src/services/resourceContracts.js`: creation payload allowlists, response adapters and `createResourceService(api)` for lists, creation, description/status updates, deletion, comments, subtasks, pages, notifications and analytics.
- `src/services/account.js`: preview service and `createAccountService(api)` for register/login/me/providers/logout. Passwords and cookies are never placed in AsyncStorage.
- `WorkspaceProvider`: injectable workspace and account services. Local writes wait for persistence before updating the UI and block overlapping saves.

```js
const api = createBackendClient({ origin: 'https://your-api-host.example' });
const resources = createResourceService(api);
const account = createAccountService(api);
// Construct the authenticated workspace adapter at integration time.
// Do not inject the raw resource service as a WorkspaceProvider workspace service.
```

## Implemented server routes

| Feature | Routes relative to /api/v1 |
| --- | --- |
| Account | POST /auth/register, /auth/login, /auth/logout; GET /auth/me, /auth/providers |
| Google (browser flow) | GET /auth/google/start, /auth/google/callback |
| Projects | GET/POST /projects |
| Work items | GET/POST /work-items; PATCH/DELETE /work-items/:id; PATCH /work-items/:id/status |
| Collaboration | GET/POST /work-items/:id/comments; GET/POST /work-items/:id/subtasks; PATCH /subtasks/:id |
| Team | GET/POST /team/members; PATCH/DELETE /team/members/:id |
| Cycles | GET/POST /cycles; PATCH /cycles/:id |
| Modules | GET/POST /modules |
| Pages | GET/POST /pages; PATCH/DELETE /pages/:id |
| Milestones/initiatives | GET/POST /milestones; GET/POST /initiatives |
| Analytics | GET /analytics |
| Notifications | GET /notifications; POST /notifications/:id/read, /notifications/read-all |

Only actions exposed by the current StoryOn frontend are shown in the mobile UI; the catalogue also records existing server capabilities for later integration.

## Field mappings

- Work-item `project` -> `project_id`, `assignee` -> `assignee_id`, `due` -> `due_date`, `cycleId` -> `cycle_id`, `moduleId` -> `module_id`. Server `type` is retained. Optional links/dates use null. Local-only history, attachments, custom values and release IDs are excluded.
- Planning uses `project_id`, `start_date`, `end_date`, `lead_id` / `owner_id`, `project_ids` and `target_date`.
- Pages write `body` from the mobile editor's `preview`; reads prefer full `body` over a truncated `preview`.
- Comments use `{ body }`; subtasks use `{ title }` and `{ completed }` rather than whole local arrays.
- Member creation sends `{ email, role }`, with role member/viewer/admin. The server resolves the existing account and enforces access.
- Name-based legacy selections resolve only when exactly one matching ID exists. Ambiguous/missing references fail rather than selecting an arbitrary account/project. Preserve stable server IDs when replacing the demo data.

## Later integration work

1. Restore the authenticated session with `/auth/me`; start with no authenticated user, not the preview identity. Coordinate login/logout with replacement/clearing of workspace state and caches. The preview sign-out gate is not an authorization boundary.
2. Implement `loadWorkspace()` and `commit(current, change)` with the resource service. A successful commit must return the canonical updated view model; do not post a whole device snapshot. Use dedicated comment/subtask endpoints, load item details on entry, and retain server IDs for updates. Handle partial success by refetching the affected resource, not retrying a create blindly.
3. Use server analytics for live metrics. Current cycle/module read responses contain display dates, and item responses omit several editable link IDs and timestamps. Do not invent ISO dates or identifiers from those display strings; preserve read-only projections or extend the backend response contract during integration.
4. Validate native cookie persistence, HTTPS/CORS and session expiry on Android/iOS. Browser OAuth redirect routes alone are not a native OAuth integration; keep the Google action disabled until a secure native callback flow is supplied.
5. Treat API authorization as authoritative. Surface 401/403/409/422/429 responses and load/retry states. The local workspace is for frontend review and does not enforce production roles.

No production connection is enabled by an environment variable alone. Existing device snapshots use `guildboard:demo:v1`, schema 4; keep live session data separate from that demo store.
