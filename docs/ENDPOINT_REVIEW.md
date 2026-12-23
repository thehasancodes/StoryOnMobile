# Endpoint review — 2026-12-24

> Frontend-only handoff: the backend implementation described below was reverted at the user's request. Project deletion remains an expected frontend contract for the backend developer to implement. Historical backend test results below do not apply to the current backend. The optional sibling-router comparison will report this known missing endpoint.

Scope: all 42 frontend method/path entries compared with the sibling Rust router; static review of authentication, workspace scoping, request mapping and mutation handlers. This is not a live deployment or database integration test.

## Change

Added `DELETE /api/v1/projects/{project_id}` in the sibling StoryOn backend. It uses the existing authenticated-user extractor, checks owner/admin role in the workspace selected by project reads, and holds the membership lock through the delete transaction. It returns 403 for insufficient membership/role, 404 for a project outside that workspace or already deleted, and 204 after success. Invalid UUIDs are rejected by the path extractor. Workspace caches are invalidated after commit.

Existing foreign keys cascade work items, comments, subtasks, cycles, modules, milestones and initiative/project links. Pages remain with a null project reference; initiatives remain. No migration was needed. No real records were deleted during this review.

## Route coverage

| Group | Method/path entries | Static review |
| --- | ---: | --- |
| Health | 1 | Health response includes database state |
| Account and Google | 7 | Account/session endpoints and browser OAuth routes registered; native Google flow remains disabled |
| Projects | 3 | List/create and new authenticated admin delete registered |
| Work items | 5 | Create/update/status/delete mappings registered; delete permission concern below |
| Comments and subtasks | 5 | Read/create/update mappings registered and workspace scoped |
| Team | 4 | Admin checks and owner protection present; workspace selection concern below |
| Cycles | 3 | List/create/update mappings registered |
| Modules | 2 | List/create mappings registered |
| Pages | 4 | List/create/update/delete mappings registered |
| Milestones and initiatives | 4 | List/create mappings registered |
| Analytics | 1 | Server metrics consumed by frontend |
| Notifications | 3 | Reads and updates scoped to authenticated user |

## Outstanding findings

1. `projects::delete_work_item` checks active workspace membership but not owner/admin role. The mobile UI's admin-only restriction is therefore not enforced by the server.
2. Project/work-item writes, collaboration, planning and operations writes generally check active membership without excluding `viewer`. If viewer means read-only, server-side write authorization needs a separate correction across these handlers.
3. `workspace::admin_workspace_id` selects an administrative membership using a different ordering/filter from ordinary workspace reads. A multi-workspace user can administer a workspace different from the one displayed. The new project deletion checks the read-selected workspace, but existing team writes retain this issue.
4. Workspace selection orders by a boolean owner expression ascending, then join time, with no unique tie-breaker. The new route follows that existing selection; a shared explicit active-workspace policy would avoid ambiguity.
5. Work-item reads omit cycle/module IDs and assignee ID; list limits and null-update limitations remain as documented in BACKEND_CONTRACT.md.

The route catalog comparison and frontend tests use simulated responses. Live session cookies, database cascades, cross-workspace denials and deployment reachability require integration testing against a disposable database.

## Verification results

- Frontend lint and JavaScript typecheck passed.
- All 71 frontend tests passed, including comparison of every method/path with the actual sibling Rust router.
- Backend compiled and all four Rust unit tests passed, including the new project-delete role test.
- Rust formatting checks passed for both changed backend files.
- No live HTTP/database integration test was performed; the role unit test does not exercise the SQL transaction or cascade behavior.
