# StoryOn endpoint coverage

The frontend expects 42 method and path combinations. The local backend currently lacks project deletion; implementing that endpoint belongs to the backend developer. The test compares both directions against `tests/fixtures/storyon-routes.json` and checks the Rust router when the sibling checkout exists. Paths below are relative to `/api/v1`. See [the endpoint review](ENDPOINT_REVIEW.md) for remaining authorization findings and verification limits.

| Feature | Operations | Application use |
| --- | --- | --- |
| Health | GET /health | Connection check on a load failure |
| Account | POST /auth/register, /auth/login, /auth/logout and GET /auth/me, /auth/providers | Account form, session restoration, provider discovery and drawer sign-out |
| Google | GET /auth/google/start, /auth/google/callback | Browser flow only. The server handles the callback. |
| Projects | GET and POST /projects, DELETE /projects/:id | Dashboard, project catalogue and confirmed deletion |
| Work items | GET and POST /work-items, PATCH and DELETE /work-items/:id, PATCH /work-items/:id/status | Creation, editing, status moves and confirmed deletion |
| Collaboration | GET and POST /work-items/:id/comments and /work-items/:id/subtasks, PATCH /subtasks/:id | Discussion and subtasks |
| Team | GET and POST /team/members, PATCH and DELETE /team/members/:id | Membership and role management |
| Cycles | GET and POST /cycles, PATCH /cycles/:id | Cycle summaries, creation and editing |
| Modules | GET and POST /modules | Planning and creation |
| Pages | GET and POST /pages, PATCH and DELETE /pages/:id | Reading, editing and deletion |
| Milestones and initiatives | GET and POST /milestones and /initiatives | Planning and creation |
| Analytics | GET /analytics | Workspace and project totals |
| Notifications | GET /notifications, POST /notifications/:id/read and /notifications/read-all | Individual and bulk read state |

Catalogue checks and simulated responses do not verify a deployment. See [the contract](BACKEND_CONTRACT.md) for session and workspace limitations.
