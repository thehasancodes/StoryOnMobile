# Backend integration contract

The mobile app still runs locally by default. This catalogue is an executable client contract, not a deployed backend. Paths are relative to `/api/v1`. Entries marked **Proposed** extend the website specification and must be agreed with the backend team.

Use `createBackendClient({ origin, getHeaders })` from `src/services/backend.js`. Pass session headers from an authenticated session provider, never from the demo snapshot. Calls accept `params`, `query`, `body`, `signal`, and `idempotencyKey`. Results retain `{ data, meta }`; 204 becomes `{ data: null }`. Server failures expose status/code/requestId. No mutation retries or local success fallback occur.

Example:

```js
const api = createBackendClient({ origin: configuredOrigin, getHeaders: sessionHeaders });
const response = await api.call('getWorkItemsByWorkItemId', {
  params: { workItemId }, signal,
});
```

`WorkspaceProvider` accepts a stable `service` prop. The optional `createRemoteWorkspaceService(api, workspaceId)` implements its load/commit boundary using the proposed bootstrap/changes endpoints. Do not enable it until the server implements the snapshot contract, sessions and workspace permissions. This adapter is a transition aid; the granular resource endpoints below support a later paginated cache.

## Snapshot and mutation protocol

- `GET .../bootstrap` returns `{data: <workspace snapshot>}`. Include schemaVersion 4, revision, every collection from `demoWorkspace()`, plus itemEvents and transfers. Settings include historyStartedAt. Records use stable string IDs. Return fully hydrated snapshots for this adapter; use resource endpoints for pagination.
- `POST .../changes` takes `{resource, id, values, operation, expectedRevision, clientMutationId}` and returns the complete canonical snapshot. The server allocates new IDs, validates all fields and references, authorizes workspace membership, applies a change atomically and increments revision. `operation` is `save` or `delete`; currently local delete is limited to saved views. Do not interpret arbitrary resource names as database table names.
- An Idempotency-Key is required for retryable writes. Reuse the same key only for the exact same mutation. On 409, refresh and let the user resolve conflicts; on 401 reauthenticate; on 403 show no-access. The client performs no automatic write retries. Never silently fall back to local storage after an API failure.
- Item events: `{id,itemId,projectId,cycleId,estimate,at,type,from,to}`. Type is `created` or `status`; timestamps are ISO UTC. Track events independently of the local 100-row audit display. Older records without reliable creation/status timestamps remain unknown.
- Worklogs: `{id,item,seconds,recordedAt,projectId}`. Store historical project ID at log time. Analytics date windows and Monday-based weeks use UTC. Completion trends count transitions, velocity counts each item once per window using its last completion snapshot, lead time uses known creation to first completion. Return counts and coverage metadata.
- Custom values are stored by field ID in `customValues`; definitions include type, used, required, options. Initiative relationships use `projectIds`; server validates IDs and derives rollups.
- Imports: preview returns mapping validation errors, row totals and a preview token; execution creates a job. Exports return a job ID and then an authorized download URL. Transfer history reports job states, not guessed success. Native share sheets cannot confirm delivery.
- Attachment creation should return upload metadata and stable identity; downloads require authorization. The current picker still stores local filename references, not uploads.
- Publishing returns a server-issued public URL; `.example` URLs shown locally are placeholders. Public comments require server moderation/access controls. Desk portal queries must use verified requester identity, never trust the preview requester filter.
- OAuth start returns the authorization URL/state and callback validates them on the server. AI endpoints enforce permitted context, approvals and activity logs; frontend toggles do not enforce policy. Never send provider secrets to this client.

## Endpoint catalogue

| Client operation | Method | Path | Origin |
|---|---|---|---|
| `postAuthRegister` | POST | `/auth/register` | Website spec |
| `postAuthLogin` | POST | `/auth/login` | Website spec |
| `postAuthLogout` | POST | `/auth/logout` | Website spec |
| `postAuthRefresh` | POST | `/auth/refresh` | Website spec |
| `postAuthForgotPassword` | POST | `/auth/forgot-password` | Website spec |
| `postAuthResetPassword` | POST | `/auth/reset-password` | Website spec |
| `getMe` | GET | `/me` | Website spec |
| `getWorkspaces` | GET | `/workspaces` | Website spec |
| `postWorkspaces` | POST | `/workspaces` | Website spec |
| `getWorkspacesByWorkspaceId` | GET | `/workspaces/:workspaceId` | Website spec |
| `patchWorkspacesByWorkspaceId` | PATCH | `/workspaces/:workspaceId` | Website spec |
| `getWorkspacesByWorkspaceIdMembers` | GET | `/workspaces/:workspaceId/members` | Website spec |
| `postWorkspacesByWorkspaceIdInvitations` | POST | `/workspaces/:workspaceId/invitations` | Website spec |
| `getWorkspacesByWorkspaceIdRoles` | GET | `/workspaces/:workspaceId/roles` | Website spec |
| `patchWorkspacesByWorkspaceIdSettings` | PATCH | `/workspaces/:workspaceId/settings` | Website spec |
| `getWorkspacesByWorkspaceIdProjects` | GET | `/workspaces/:workspaceId/projects` | Website spec |
| `postWorkspacesByWorkspaceIdProjects` | POST | `/workspaces/:workspaceId/projects` | Website spec |
| `getProjectsByProjectId` | GET | `/projects/:projectId` | Website spec |
| `patchProjectsByProjectId` | PATCH | `/projects/:projectId` | Website spec |
| `getProjectsByProjectIdSettings` | GET | `/projects/:projectId/settings` | Website spec |
| `getProjectsByProjectIdMembers` | GET | `/projects/:projectId/members` | Website spec |
| `getProjectsByProjectIdWorkItems` | GET | `/projects/:projectId/work-items` | Website spec |
| `postProjectsByProjectIdWorkItems` | POST | `/projects/:projectId/work-items` | Website spec |
| `getWorkItemsByWorkItemId` | GET | `/work-items/:workItemId` | Website spec |
| `patchWorkItemsByWorkItemId` | PATCH | `/work-items/:workItemId` | Website spec |
| `deleteWorkItemsByWorkItemId` | DELETE | `/work-items/:workItemId` | Website spec |
| `postWorkItemsByWorkItemIdComments` | POST | `/work-items/:workItemId/comments` | Website spec |
| `getWorkItemsByWorkItemIdActivity` | GET | `/work-items/:workItemId/activity` | Website spec |
| `postWorkItemsByWorkItemIdAttachments` | POST | `/work-items/:workItemId/attachments` | Website spec |
| `postWorkItemsByWorkItemIdRelations` | POST | `/work-items/:workItemId/relations` | Website spec |
| `postWorkItemsByWorkItemIdSubtasks` | POST | `/work-items/:workItemId/subtasks` | Website spec |
| `postWorkItemsByWorkItemIdTransition` | POST | `/work-items/:workItemId/transition` | Website spec |
| `getProjectsByProjectIdCycles` | GET | `/projects/:projectId/cycles` | Website spec |
| `postProjectsByProjectIdCycles` | POST | `/projects/:projectId/cycles` | Website spec |
| `getProjectsByProjectIdModules` | GET | `/projects/:projectId/modules` | Website spec |
| `postProjectsByProjectIdModules` | POST | `/projects/:projectId/modules` | Website spec |
| `getWorkspacesByWorkspaceIdReleases` | GET | `/workspaces/:workspaceId/releases` | Website spec |
| `getWorkspacesByWorkspaceIdMilestones` | GET | `/workspaces/:workspaceId/milestones` | Website spec |
| `getWorkspacesByWorkspaceIdInitiatives` | GET | `/workspaces/:workspaceId/initiatives` | Website spec |
| `getWorkspacesByWorkspaceIdPages` | GET | `/workspaces/:workspaceId/pages` | Website spec |
| `postWorkspacesByWorkspaceIdPages` | POST | `/workspaces/:workspaceId/pages` | Website spec |
| `getPagesByPageId` | GET | `/pages/:pageId` | Website spec |
| `patchPagesByPageId` | PATCH | `/pages/:pageId` | Website spec |
| `postPagesByPageIdPublish` | POST | `/pages/:pageId/publish` | Website spec |
| `getPagesByPageIdVersions` | GET | `/pages/:pageId/versions` | Website spec |
| `getWorkspacesByWorkspaceIdNotifications` | GET | `/workspaces/:workspaceId/notifications` | Website spec |
| `postNotificationsByNotificationIdRead` | POST | `/notifications/:notificationId/read` | Website spec |
| `postNotificationsReadAll` | POST | `/notifications/read-all` | Website spec |
| `getProjectsByProjectIdWorkflows` | GET | `/projects/:projectId/workflows` | Website spec |
| `postProjectsByProjectIdWorkflows` | POST | `/projects/:projectId/workflows` | Website spec |
| `getProjectsByProjectIdAutomations` | GET | `/projects/:projectId/automations` | Website spec |
| `postProjectsByProjectIdAutomations` | POST | `/projects/:projectId/automations` | Website spec |
| `getProjectsByProjectIdRecurringRules` | GET | `/projects/:projectId/recurring-rules` | Website spec |
| `postProjectsByProjectIdRecurringRules` | POST | `/projects/:projectId/recurring-rules` | Website spec |
| `getWorkspacesByWorkspaceIdIntegrations` | GET | `/workspaces/:workspaceId/integrations` | Website spec |
| `postWorkspacesByWorkspaceIdIntegrationsByProviderConnect` | POST | `/workspaces/:workspaceId/integrations/:provider/connect` | Website spec |
| `patchIntegrationsByIntegrationId` | PATCH | `/integrations/:integrationId` | Website spec |
| `postIntegrationsByIntegrationIdTest` | POST | `/integrations/:integrationId/test` | Website spec |
| `deleteIntegrationsByIntegrationId` | DELETE | `/integrations/:integrationId` | Website spec |
| `postWorkspacesByWorkspaceIdImports` | POST | `/workspaces/:workspaceId/imports` | Website spec |
| `getImportsByImportId` | GET | `/imports/:importId` | Website spec |
| `getWorkspacesByWorkspaceIdExports` | GET | `/workspaces/:workspaceId/exports` | Website spec |
| `postWorkspacesByWorkspaceIdExports` | POST | `/workspaces/:workspaceId/exports` | Website spec |
| `getWorkspacesByWorkspaceIdAnalyticsOverview` | GET | `/workspaces/:workspaceId/analytics/overview` | Website spec |
| `getProjectsByProjectIdAnalytics` | GET | `/projects/:projectId/analytics` | Website spec |
| `getWorkspacesByWorkspaceIdAuditLog` | GET | `/workspaces/:workspaceId/audit-log` | Website spec |
| `workspaceSnapshot` | GET | `/workspaces/:workspaceId/bootstrap` | Proposed |
| `workspaceChange` | POST | `/workspaces/:workspaceId/changes` | Proposed |
| `googleOAuthStart` | POST | `/auth/oauth/google/start` | Proposed |
| `googleOAuthCallback` | POST | `/auth/oauth/google/callback` | Proposed |
| `search` | GET | `/workspaces/:workspaceId/search` | Proposed |
| `analyticsTrends` | GET | `/workspaces/:workspaceId/analytics/trends` | Proposed |
| `weeklyEffort` | GET | `/workspaces/:workspaceId/worklogs/weekly` | Proposed |
| `listWorklogs` | GET | `/workspaces/:workspaceId/worklogs` | Proposed |
| `createWorklog` | POST | `/work-items/:workItemId/worklogs` | Proposed |
| `deleteAttachment` | DELETE | `/work-items/:workItemId/attachments/:attachmentId` | Proposed |
| `downloadAttachment` | GET | `/work-items/:workItemId/attachments/:attachmentId/download` | Proposed |
| `deleteRelation` | DELETE | `/work-items/:workItemId/relations/:relationId` | Proposed |
| `updateSubtask` | PATCH | `/work-items/:workItemId/subtasks/:subtaskId` | Proposed |
| `deleteSubtask` | DELETE | `/work-items/:workItemId/subtasks/:subtaskId` | Proposed |
| `listFields` | GET | `/workspaces/:workspaceId/custom-fields` | Proposed |
| `createField` | POST | `/workspaces/:workspaceId/custom-fields` | Proposed |
| `updateField` | PATCH | `/custom-fields/:fieldId` | Proposed |
| `listViews` | GET | `/workspaces/:workspaceId/saved-views` | Proposed |
| `createView` | POST | `/workspaces/:workspaceId/saved-views` | Proposed |
| `updateView` | PATCH | `/saved-views/:viewId` | Proposed |
| `deleteView` | DELETE | `/saved-views/:viewId` | Proposed |
| `updateCycle` | PATCH | `/cycles/:cycleId` | Proposed |
| `updateModule` | PATCH | `/modules/:moduleId` | Proposed |
| `createRelease` | POST | `/workspaces/:workspaceId/releases` | Proposed |
| `updateRelease` | PATCH | `/releases/:releaseId` | Proposed |
| `createMilestone` | POST | `/workspaces/:workspaceId/milestones` | Proposed |
| `updateMilestone` | PATCH | `/milestones/:milestoneId` | Proposed |
| `createInitiative` | POST | `/workspaces/:workspaceId/initiatives` | Proposed |
| `updateInitiative` | PATCH | `/initiatives/:initiativeId` | Proposed |
| `initiativeProjects` | PUT | `/initiatives/:initiativeId/projects` | Proposed |
| `previewImport` | POST | `/workspaces/:workspaceId/imports/preview` | Proposed |
| `transferHistory` | GET | `/workspaces/:workspaceId/transfers` | Proposed |
| `exportStatus` | GET | `/exports/:exportId` | Proposed |
| `exportDownload` | GET | `/exports/:exportId/download` | Proposed |
| `publishingSettings` | PATCH | `/pages/:pageId/publishing` | Proposed |
| `unpublishPage` | DELETE | `/pages/:pageId/publish` | Proposed |
| `publicPage` | GET | `/public/pages/:publicId` | Proposed |
| `publicComment` | POST | `/public/pages/:publicId/comments` | Proposed |
| `deskRequests` | GET | `/workspaces/:workspaceId/desk/requests` | Proposed |
| `createDeskRequest` | POST | `/workspaces/:workspaceId/desk/requests` | Proposed |
| `updateDeskRequest` | PATCH | `/desk/requests/:requestId` | Proposed |
| `deskSettings` | PATCH | `/workspaces/:workspaceId/desk/settings` | Proposed |
| `publicDeskIntake` | POST | `/public/desk/:portalId/requests` | Proposed |
| `requesterPortal` | GET | `/portals/:portalId/requests` | Proposed |
| `securityRecommendations` | GET | `/workspaces/:workspaceId/security/recommendations` | Proposed |
| `aiSettings` | GET | `/workspaces/:workspaceId/ai/settings` | Proposed |
| `updateAiSettings` | PATCH | `/workspaces/:workspaceId/ai/settings` | Proposed |
| `aiAssist` | POST | `/workspaces/:workspaceId/ai/requests` | Proposed |
| `aiRequestStatus` | GET | `/ai/requests/:requestId` | Proposed |
| `aiMemory` | GET | `/workspaces/:workspaceId/ai/memory` | Proposed |
| `deleteAiMemory` | DELETE | `/workspaces/:workspaceId/ai/memory` | Proposed |
| `aiAgents` | GET | `/workspaces/:workspaceId/ai/agents` | Proposed |
| `updateAiAgent` | PATCH | `/ai/agents/:agentId` | Proposed |
| `aiApplets` | GET | `/workspaces/:workspaceId/ai/applets` | Proposed |
| `createAiApplet` | POST | `/workspaces/:workspaceId/ai/applets` | Proposed |
| `aiApproval` | POST | `/ai/requests/:requestId/approval` | Proposed |
| `aiActivity` | GET | `/workspaces/:workspaceId/ai/activity` | Proposed |
