# Current StoryOn parity review

Reference: StoryOn's current App.jsx, Sidebar.jsx and connected forms/views, inspected 2026-12-21. Earlier documentation describing 35 destinations is superseded.

## Navigation

Exactly 14 destinations: Home, Projects, Work items, Board, Cycles, Modules, Calendar, Milestones, Initiatives, Pages, Analytics, Team, Notifications and Account. The shared menu also controls command search. Removed destinations redirect home and unsupported editor routes show an unavailable state.

Removed: Releases, Roadmap, Time tracking, Integrations, Integration settings, Imports & exports, Workflows, Automations, Saved views, Audit log, Onboarding, Workspace, Roles & permissions, Custom fields, Recurring work, Publishing, AI lab, Desk, Admin settings, UI states and Settings.

## Behavior

- Project creation generates its key; unsupported project edit/archive actions are removed.
- Work items support creation, description/status changes, comments, subtasks, read-only same-workspace relations and confirmed deletion. Attachment controls, editable relations, custom values and release assignment are removed.
- Planning forms include project/goal/Paused cycle status, module description/lead, milestone status and initiative description/owner/projects. Unsupported update actions are removed.
- Pages support full-body reading/editing without publishing settings, public URLs or visitor comments.
- Calendar shows work-item deadlines. Analytics shows created/completed/active work, points, recorded lead time and progress by project; the older time/velocity/export dashboards are removed.
- Team adds an account email with member/viewer/admin role and supports confirmed removal. Account supports preview profile/sign-out and validated sign-in/registration forms; reset and Google remain unavailable. Sign-out gates workspace screens behind the account form.
- Changes remain local. Historic snapshots and migration helpers are retained for compatibility; removed collections are not reachable from the UI.

## Verification

Lint, JavaScript typechecking and Node tests cover supported/removed routes, signed-out rendering, empty collections, form validation, work-item/member deletion, persisted changes and actual API mappings. The backend route fixture is checked against the sibling source when present and allows standalone mobile checkouts to run tests.

Final results: 51 Node tests passed; lint, typecheck and git diff --check passed; Android and iOS production Hermes exports passed (dist-parity). The compiler required execution outside the restricted sandbox. Render smoke tests use native mocks; physical-device layout, keyboard, gesture and accessibility walkthroughs remain manual acceptance checks. No live-server interoperability is claimed.

See [BACKEND_CONTRACT.md](BACKEND_CONTRACT.md) for the later integration steps and known server response-shape limits.
