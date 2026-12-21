// Drawer, quick search and route validation share this menu.
export const groups = {
  Workspace: ['Home', 'Projects', 'Work items', 'Board', 'Cycles', 'Modules',
    'Calendar', 'Milestones', 'Initiatives', 'Pages', 'Analytics'],
  Manage: ['Team', 'Notifications', 'Account'],
};
export const sections = Object.values(groups).flat();
export const slug = name => name.toLowerCase().replace(/[^a-z]+/g, '-');
