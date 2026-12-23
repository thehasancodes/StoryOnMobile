export function canManageWorkspace(user, members) {
  return !!user?.id && members.some(member => member.id === user.id &&
    member.status === 'active' && ['owner', 'admin'].includes(member.role));
}

export function accountErrorMessage(error, signup) {
  if (error?.status === 401) return 'The email or password is incorrect.';
  if (signup && error?.status === 409) return 'Could not create this account. Check the details or try signing in.';
  if (error?.status === 429) return 'Too many attempts. Wait a moment before trying again.';
  if ([400, 422].includes(error?.status)) return 'Check your account details and try again.';
  return 'Could not reach your account. Check your connection and try again.';
}

export function createAccountService(api) {
  return {
    getCurrentUser: () => api.call('getMe'),
    getProviders: () => api.call('authProviders'),
    authenticate: (signup, body) => api.call(signup ? 'postAuthRegister' : 'postAuthLogin', { body }),
    signOut: () => api.call('postAuthLogout'),
  };
}
