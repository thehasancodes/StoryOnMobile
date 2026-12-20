import { router } from 'expo-router';

// Drawer, quick search and route validation share this menu.
export const groups = {
  Workspace: ['Home', 'Projects', 'Work items', 'Board', 'Cycles', 'Modules', 'Releases',
    'Roadmap', 'Calendar', 'Milestones', 'Initiatives', 'Pages', 'Analytics', 'Time tracking'],
  Manage: ['Team', 'Notifications', 'Integrations', 'Integration settings', 'Imports & exports',
    'Workflows', 'Automations', 'Saved views', 'Audit log', 'Onboarding', 'Account'],
  Administration: ['Workspace', 'Roles & permissions', 'Custom fields', 'Recurring work',
    'Publishing', 'Desk', 'Admin settings', 'UI states', 'Settings'],
};
export const sections = Object.values(groups).flat();
export const slug = name => name.toLowerCase().replace(/[^a-z]+/g, '-');
export function go(name, params = {}) {
  if (name === 'Home') return router.dismissTo('/');
  router.navigate({ pathname: '/[section]', params: { section: slug(name), ...params } });
}
export const openItem = id => router.push({ pathname: '/item/[id]', params: { id } });
export const edit = (kind, params = {}) => router.push({ pathname: '/edit/[kind]', params: { kind, ...params } });
export const back = () => router.canGoBack() ? router.back() : router.replace('/');
