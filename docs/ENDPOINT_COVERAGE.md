# Frontend endpoint coverage

API activation and live-device verification are deferred. This inventory describes code wiring, not a verified deployment.

| API operations | Frontend entry point |
| --- | --- |
| Register, login, logout, current user | Account form and workspace session restoration |
| Auth providers | Provider discovery in workspace provider |
| Google start | Account Google button on web when configured |
| Google callback | Server-owned redirect; browser returns to app and restores session |
| Projects list/create | Projects and new-project form |
| Items list/create/update/delete | Work list, creation/editor, detail deletion; create uses backend item_type |
| Item status | Board Move, detail workflow, dashboard completion |
| Comments list/create | Item discussion |
| Subtasks list/create/update | Item overview |
| Members list/create/update/delete | Team, add-by-email, role choices, removal |
| Cycles list/create/update | Cycles, new-cycle form, edit-cycle form |
| Modules list/create | Modules and new-module form |
| Pages list/create/update/delete | Pages, Markdown editor, page deletion |
| Milestones list/create | Milestones and creation form |
| Initiatives list/create | Initiatives and creation form |
| Analytics | Analytics screen |
| Notifications list/read/read-all | Notifications screen |

Editing exposes only server-supported fields. Project, module, milestone and initiative update/delete endpoints do not exist in the current server contract. Native Google OAuth has no compatible callback/session transfer contract and remains unavailable on Android/iOS.

The broader requested UI features (drag-and-drop, table/timeline views, saved views, workspace/project settings, attachments, releases, time tracking, integrations, automation and AI settings) are not completed by this endpoint-wiring work. Many require additional server contracts; no endpoints have been invented for them.
