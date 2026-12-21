// Replace this injected service with createAccountService(api) when sessions are integrated.
// Demo credentials are intentionally discarded, never stored or transmitted.
export const previewUser = { id: 'preview', display_name: 'Guildmaster', email: 'guildmaster@example.com' };
export const previewAccountService = {
  async authenticate(signup, { email, display_name }) {
    return { id: 'preview', email, display_name: signup ? display_name : email.split('@')[0] };
  },
  async signOut() {},
};

export function createAccountService(api) {
  return {
    getCurrentUser: () => api.call('getMe'),
    getProviders: () => api.call('authProviders'),
    authenticate: (signup, body) => api.call(signup ? 'postAuthRegister' : 'postAuthLogin', { body }),
    signOut: () => api.call('postAuthLogout'),
  };
}
