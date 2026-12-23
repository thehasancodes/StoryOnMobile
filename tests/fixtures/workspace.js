// Stable API and screen examples stay independent of the temporary Expo Go preview.
export function workspaceFixture() {
  const projects = [
    { id: 'web', key: 'WEB', name: 'Website Redesign', color: 'mint' },
    { id: 'mobile', key: 'MOB', name: 'Mobile', color: 'gold' },
  ];
  const items = projects.flatMap(project => ['In Progress', 'Todo', 'Done'].map((status, i) => ({
    id: project.key + '-' + (i + 1), project: project.id, type: 'Bug', title: 'Fix menu ' + (i + 1),
    assignee: 'Alex', priority: i ? 'Medium' : 'High', status, due: '2027-01-01', estimate: 3,
    labels: ['navigation'], comments: [], subtasks: [], files: [], relations: [],
  })));
  return {
    projects, items,
    members: [{ id: '1', name: 'Alex', role: 'member', status: 'active', email: 'alex@example.invalid' }],
    cycles: [{ id: 'c', name: 'Winter', project: 'Website Redesign', status: 'Current', goal: '',
      dates: 'Dec 16 – Dec 27', progress: 0, total: 1, completed: 0 }],
    modules: [{ id: 'm', name: 'Navigation', project: 'Website Redesign', progress: 0 }],
    milestones: [{ id: 'ms', title: 'Beta', project: 'Website Redesign', status: 'Planned', targetDate: '2027-01-15' }],
    initiatives: [{ id: 'i', name: 'Improve navigation', projects: 3, progress: 0 }],
    pages: [{ id: 'p', title: 'Guide', preview: 'Welcome', category: 'Wiki' }],
    notifications: [{ id: 'n', title: 'Assigned work', text: 'Fix menu', read: false }],
    settings: { name: 'Test workspace' },
  };
}

// Additional collections required by the old on-device snapshot format.
export function legacyWorkspace() {
  const data = workspaceFixture();
  return {
    ...data, releases: [], roles: [], integrations: [], audit: [], fields: [], recurring: [],
    automations: [], desk: [], teamspaces: [], views: [], logs: [], timer: null,
    cycles: data.cycles.map(row => ({ ...row, startDate: '', endDate: '' })),
    modules: data.modules.map(row => ({ ...row, startDate: '', endDate: '' })),
  };
}
