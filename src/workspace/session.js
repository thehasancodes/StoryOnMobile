import { createBackendClient } from '../services/api/client.js';
import { createAccountService } from '../services/api/account.js';
import { createRemoteWorkspace, mergeItemDetails } from '../services/api/remoteWorkspace.js';

export function configureWorkspace(origin, development = false) {
  if (!origin) return null;
  try {
    const api = createBackendClient({ origin, development });
    return { service: createRemoteWorkspace(api), accountService: createAccountService(api) };
  } catch {
    return null;
  }
}

// An expired cookie can also be reported by a collection request after /auth/me.
export async function restoreSession(accountService, service, expectedId = null, signal = undefined) {
  try {
    const user = await accountService.getCurrentUser(signal);
    if (![user?.id, user?.email, user?.display_name].every(value => typeof value === 'string' && value.trim())) throw Error('Invalid account response');
    if (expectedId && user.id !== expectedId) return null;
    return { user, data: await service.loadWorkspace(signal) };
  } catch (error) {
    if (error.status === 401 || error.status === 403) return null;
    throw error;
  }
}

// A pushed editor keeps its parent detail screen mounted. Release only after the last owner leaves.
export function withoutClosedDetails(data, owners) {
  let items;
  data.items.forEach((item, index) => {
    if (!item.detailsLoaded || owners.has(item.id)) return;
    items ??= data.items.slice();
    items[index] = { ...item, detailsLoaded: false, comments: [], subtasks: [] };
  });
  return items ? { ...data, items } : data;
}

// A request belongs to one signed-in session. Unrelated workspace updates may finish first.
export function loadDetails(dataRef, requests, service, id) {
  if (requests.has(id)) return requests.get(id).promise;
  const session = dataRef.current?.session;
  const item = dataRef.current?.items.find(row => row.id === id);
  if (!item) return Promise.resolve();
  const controller = new AbortController();
  const promise = service.itemDetails(id, controller.signal).then(details => {
    if (controller.signal.aborted || dataRef.current?.session !== session) return;
    const current = dataRef.current;
    const latest = current?.items.find(row => row.id === id);
    if (!latest || (latest.detailsLoaded && latest.comments !== item.comments)) return;
    const items = current.items.map(row => row.id === id ? { ...row, ...details, detailsLoaded: true } : row);
    dataRef.current = { ...current, items };
    return dataRef.current;
  }).finally(() => {
    if (requests.get(id)?.controller === controller) requests.delete(id);
  });
  requests.set(id, { controller, promise });
  return promise;
}

// Read the reference at invocation time so a retained save callback cannot overwrite newer data.
export async function commitLatest(dataRef, commit, change) {
  const before = dataRef.current;
  const next = await commit(before, change);
  if (dataRef.current !== before) {
    if (!dataRef.current || dataRef.current.session !== before.session) return null;
    next.items = mergeItemDetails(next.items, dataRef.current.items, change.resource === 'items' ? change.id : null);
  }
  if (before.session) next.session = before.session;
  dataRef.current = next;
  return next;
}

export function workspaceErrorMessage(error, remote = false) {
  if (error?.outcomeUnknown) return 'The server may have saved this change. Refresh and check before submitting again.';
  switch (error?.status) {
    case 401: return 'Your session has expired. Sign in again before retrying.';
    case 403: return 'You do not have permission to make this change.';
    case 409: return 'The workspace changed elsewhere. Reload it and review your changes before saving again.';
    case 400:
    case 422: return 'The server rejected these values. Review the form and try again.';
    case 429: return 'Too many requests. Wait a moment before trying again.';
    default:
      if (remote) return 'The workspace service could not complete the request. Check your connection and try again.';
      return 'Check device storage and try again.';
  }
}
