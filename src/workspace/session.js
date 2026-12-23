import { createBackendClient } from '../services/api/client.js';
import { createAccountService } from '../services/api/account.js';
import { createRemoteWorkspace } from '../services/api/remoteWorkspace.js';

export function configureWorkspace(origin) {
  if (!origin) return null;
  try {
    const api = createBackendClient({ origin });
    return { service: createRemoteWorkspace(api), accountService: createAccountService(api) };
  } catch {
    return null;
  }
}

// An expired cookie can also be reported by a collection request after /auth/me.
export async function restoreSession(accountService, service, expectedId = null) {
  try {
    const user = await accountService.getCurrentUser();
    if (!user?.id || !user.email || !user.display_name) throw Error('Invalid account response');
    if (expectedId && user.id !== expectedId) return null;
    return { user, data: await service.loadWorkspace() };
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

// Read the reference at invocation time so a retained save callback cannot overwrite newer data.
export async function commitLatest(dataRef, commit, change) {
  const next = await commit(dataRef.current, change);
  dataRef.current = next;
  return next;
}

export function workspaceErrorMessage(error, remote = false) {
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
