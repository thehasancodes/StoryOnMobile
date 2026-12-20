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
