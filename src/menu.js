// Drawer, quick search and route validation share this menu.
export const groups = {
  Workspace: ['Home', 'Projects', 'Work items', 'Board', 'Cycles', 'Modules', 'Releases',
    'Roadmap', 'Calendar', 'Milestones', 'Initiatives', 'Pages', 'Analytics', 'Time tracking'],
  Manage: ['Team', 'Notifications', 'Integrations', 'Integration settings', 'Imports & exports',
    'Workflows', 'Automations', 'Saved views', 'Audit log', 'Onboarding', 'Account'],
  Administration: ['Workspace', 'Roles & permissions', 'Custom fields', 'Recurring work',
    'Publishing', 'AI lab', 'Desk', 'Admin settings', 'UI states', 'Settings'],
};
export const sections = Object.values(groups).flat();
export const slug = name => name.toLowerCase().replace(/[^a-z]+/g, '-');
