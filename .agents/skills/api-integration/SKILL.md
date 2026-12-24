---
name: api-integration
description: Connect StoryOnMobile campaigns, quests, members or other Guildboard features to a documented backend, including request handling, data mapping and recovery from failures.
---

# API integration

## Objective

Connect the requested feature to real data with a small JavaScript integration that preserves Guildboard's UI and keeps the dashboard usable on unreliable mobile connections.

## Activation conditions

Use for remote reads, writes, authentication, pagination or replacing a specified demo flow with a backend. Local interactions and placeholder toasts alone do not require an API.

## Implementation rules

- Read root `AGENTS.md` for SDK guidance. Inspect `src/services/`, `src/data.js` and the consuming components. The initial dashboard uses demo records and local updates in `App.js`. Treat these as UI examples, never as an API contract.
- Verify the endpoint, method, auth requirements, payload, identifiers, response and errors from the supplied contract or existing service. If a required detail is missing, flag it and limit work to confirmed behavior.
- Prefer built-in `fetch` and small JavaScript functions in `src/services/`. Keep transport and response mapping there, request state with the consuming feature, and rendering in existing JSX components. Share request logic only when it repeats.
- Check HTTP status and expected response content before using data. Map stable IDs, progress, priority and status once. Keep presentation choices such as badge tones in app code.
- Use the project's approved authentication and secure storage mechanisms where available. Keep server secrets out of client code and public configuration. Exclude tokens, personal data and raw payloads from logs and user-facing errors.

## Workflow

1. Trace one requested operation from its trigger to all dependent views. Decide whether the server returns a complete list, a page or authoritative totals. Never compute guild-wide totals from a single page or mix live counts with demo baselines.
2. Implement the smallest confirmed request and map the result to the existing props. Handle loading, empty, offline, failed and successful states locally. Preserve usable data during refresh.
3. Cancel or ignore stale responses when the screen, query or account changes. Guard against duplicate writes. For member submission, preserve input on failure and update the list, count and success toast together after confirmation.
4. Exercise success, malformed or empty responses, authentication failures, slow requests and retries with safe test data. Run the root checks and disclose any untested live behavior.

## Prohibited practices

- Do not invent URLs, credentials or response fields, silently replace failures with fixtures or report success for an unconfirmed write.
- Do not fetch during render, blindly retry non-idempotent writes or let older responses overwrite newer state.
- Do not introduce TypeScript, a generic client hierarchy, global cache, networking library or offline queue for a single operation.

## Validation checklist

- [ ] Request and response handling match the verified contract and preserve stable record identities.
- [ ] Loading, empty, error and retry states are reachable without blocking unrelated panels.
- [ ] Rapid taps, stale responses and failed submissions leave counts, rows and feedback consistent.
- [ ] No sensitive information leaks through configuration, logs or UI. Root check results and integration limits are reported.
