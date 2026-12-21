import { dateKey } from './model.js'

const seedProjects = [
  { id: 'web', name: 'Website Redesign', key: 'WEB', icon: '🌐', description: "Refreshing the guild's online home", color: 'mint' },
  { id: 'mobile', name: 'Mobile Application', key: 'MOB', icon: '📱', description: 'Taking the guild on the go', color: 'gold' },
  { id: 'api', name: 'Backend API', key: 'API', icon: '⚙️', description: 'Forging the engine room', color: 'purple' },
]

const seedMembers = [
  { id: 1, name: 'Althaea', role: 'Frontend', avatar: '🧝', tone: 'peach', status: 'Online', online: true },
  { id: 2, name: 'Thorin', role: 'Backend', avatar: '🧙', tone: 'gold', status: 'Online', online: true },
  { id: 3, name: 'Vax', role: 'QA', avatar: '🧝‍♂️', tone: 'lavender', status: 'Away', online: false },
  { id: 4, name: 'Mira', role: 'Product', avatar: '🧚', tone: 'mint', status: 'Online', online: true },
  { id: 5, name: 'Garrick', role: 'Design', avatar: '🛡️', tone: 'coral', status: 'Offline', online: false },
]

const seedWorkItems = [
  { id: 'WEB-142', title: 'Fix login authentication', project: 'web', status: 'In Progress', priority: 'High', type: 'Bug', assignee: 'Althaea', labels: ['frontend', 'urgent'], due: 'Today', estimate: 5 },
  { id: 'WEB-141', title: 'Review landing page design', project: 'web', status: 'Todo', priority: 'Medium', type: 'Task', assignee: 'Garrick', labels: ['design'], due: 'Tomorrow', estimate: 3 },
  { id: 'API-88', title: 'Update API documentation', project: 'api', status: 'Done', priority: 'Low', type: 'Task', assignee: 'Thorin', labels: ['docs'], due: 'Dec 23', estimate: 2 },
  { id: 'MOB-53', title: 'Test push notifications', project: 'mobile', status: 'In Progress', priority: 'Medium', type: 'Bug', assignee: 'Vax', labels: ['qa'], due: 'Dec 24', estimate: 5 },
  { id: 'WEB-139', title: 'Create responsive navigation', project: 'web', status: 'Done', priority: 'High', type: 'Story', assignee: 'Althaea', labels: ['frontend'], due: 'Dec 19', estimate: 8 },
  { id: 'MOB-52', title: 'Set up app analytics events', project: 'mobile', status: 'Backlog', priority: 'Low', type: 'Task', assignee: 'Mira', labels: ['analytics'], due: 'Jan 4', estimate: 3 },
  { id: 'API-87', title: 'Add rate limiting middleware', project: 'api', status: 'In Progress', priority: 'High', type: 'Story', assignee: 'Thorin', labels: ['platform', 'security'], due: 'Dec 22', estimate: 8 },
  { id: 'MOB-49', title: 'Draft onboarding flow', project: 'mobile', status: 'Todo', priority: 'Medium', type: 'Story', assignee: 'Mira', labels: ['product'], due: 'Dec 28', estimate: 5 },
]

const seedCycles = [
  { id: 1, name: 'Winter Sprint 4', dates: 'Dec 16 – Dec 27', progress: 64, completed: 14, total: 22, status: 'Current', color: 'mint' },
  { id: 2, name: 'Winter Sprint 5', dates: 'Dec 30 – Jan 10', progress: 0, completed: 0, total: 18, status: 'Upcoming', color: 'purple' },
  { id: 3, name: 'Autumn Sprint 3', dates: 'Dec 2 – Dec 13', progress: 100, completed: 19, total: 19, status: 'Completed', color: 'gold' },
]

const seedModules = [
  { id: 1, name: 'Authentication', project: 'Website Redesign', lead: 'Althaea', dates: 'Dec 10 – Dec 24', progress: 78, items: 9, color: 'mint' },
  { id: 2, name: 'Mobile Beta', project: 'Mobile Application', lead: 'Mira', dates: 'Dec 18 – Jan 14', progress: 42, items: 12, color: 'purple' },
  { id: 3, name: 'API v2 Release', project: 'Backend API', lead: 'Thorin', dates: 'Dec 1 – Dec 22', progress: 91, items: 16, color: 'gold' },
]

const seedPages = [
  { id: 1, title: 'Guild handbook', icon: '📖', category: 'Wiki', updated: '2 hours ago', author: 'Guildmaster', preview: 'The shared guide for how our party plans, builds, and ships.' },
  { id: 2, title: 'Website redesign brief', icon: '📝', category: 'Project page', updated: 'Yesterday', author: 'Garrick', preview: 'Goals, audience, design principles, and launch checklist for the new site.' },
  { id: 3, title: 'API architecture notes', icon: '⚙️', category: 'Project page', updated: 'Dec 18', author: 'Thorin', preview: 'Decisions and diagrams for the next generation of our service layer.' },
  { id: 4, title: 'Retro: Winter Sprint 3', icon: '🌱', category: 'Team notes', updated: 'Dec 14', author: 'Mira', preview: 'What went well, what felt sticky, and the experiments we are carrying forward.' },
]

export const statuses = ['Backlog', 'Todo', 'In Progress', 'Done']

const releases = [
  { name: 'v2.4 — The Great Refresh', date: 'Dec 30, 2026', progress: 72, items: 18, color: 'mint' },
  { name: 'v2.5 — Mobile Beta', date: 'Jan 14, 2027', progress: 34, items: 12, color: 'purple' },
  { name: 'v3.0 — API v2', date: 'Feb 2, 2027', progress: 12, items: 27, color: 'gold' }
]

const milestones = [
  { title: 'Design system locked', project: 'Website Redesign', date: 'Dec 22', progress: 100 },
  { title: 'Authentication beta', project: 'Website Redesign', date: 'Dec 24', progress: 78 },
  { title: 'Mobile beta release', project: 'Mobile Application', date: 'Jan 14', progress: 42 },
  { title: 'API v2 production cutover', project: 'Backend API', date: 'Feb 2', progress: 18 }
]

const initiatives = [
  { name: 'Make the guild faster', owner: 'Guildmaster', progress: 68, projects: 3, color: 'mint' },
  { name: 'Mobile everywhere', owner: 'Mira', progress: 42, projects: 2, color: 'purple' },
  { name: 'Platform reliability', owner: 'Thorin', progress: 81, projects: 1, color: 'gold' }
]

const integrations = [
  { name: 'GitHub', icon: '◉', description: 'Sync issues and pull requests with your projects.', tone: 'mint', connected: true },
  { name: 'GitLab', icon: '◒', description: 'Mirror issues and engineering progress.', tone: 'gold', connected: false },
  { name: 'Slack', icon: '✣', description: 'Create work items from messages and send updates.', tone: 'purple', connected: true },
  { name: 'Sentry', icon: '◈', description: 'Turn production errors into actionable work items.', tone: 'coral', connected: false },
  { name: 'Microsoft Teams', icon: '▣', description: 'Bring guild work into team conversations.', tone: 'purple', connected: false },
  { name: 'Webhooks', icon: '⌘', description: 'Send workspace events to your own services.', tone: 'mint', connected: false }
]

const notifications = [
  { title: 'Althaea mentioned you in Fix login authentication', text: 'Can you review the updated auth flow?', time: '8 min ago', icon: '💬', read: false },
  { title: 'Winter Sprint 4 is 64% complete', text: 'You have 8 days left in the current cycle.', time: '1 hour ago', icon: '◷', read: false },
  { title: 'Garrick completed Review landing page design', text: 'The design review is ready for your feedback.', time: 'Yesterday', icon: '✓', read: true },
  { title: 'New member joined the guild', text: 'Mira was added as a Product contributor.', time: 'Dec 18', icon: '♙', read: true }
]

const roles = [
  { name: 'Workspace owner', members: 1, access: 'Everything', tone: 'gold' },
  { name: 'Admin', members: 2, access: 'Workspace settings and projects', tone: 'purple' },
  { name: 'Contributor', members: 18, access: 'Create and update work items', tone: 'mint' },
  { name: 'Commenter', members: 4, access: 'View and comment', tone: 'coral' },
  { name: 'Guest', members: 3, access: 'Project-specific access', tone: 'gold' }
]

const fields = [
  { name: 'Severity', type: 'Dropdown', used: 'Bug', required: true },
  { name: 'Customer impact', type: 'Number', used: 'Feature Request', required: false },
  { name: 'Environment', type: 'Dropdown', used: 'Bug', required: true },
  { name: 'Target release', type: 'Release', used: 'All work items', required: false }
]

const audit = [
  { actor: 'Guildmaster', action: 'changed workspace settings', target: 'Notification preferences', time: '2 min ago', icon: '⚙' },
  { actor: 'Althaea', action: 'moved work item', target: 'WEB-142 · In Progress', time: '8 min ago', icon: '→' },
  { actor: 'Mira', action: 'connected integration', target: 'Slack', time: '1 hour ago', icon: '⌘' },
  { actor: 'Thorin', action: 'created a release', target: 'v3.0 — API v2', time: 'Yesterday', icon: '◆' },
  { actor: 'Guildmaster', action: 'invited a member', target: 'Garrick', time: 'Dec 18', icon: '♙' }
]

const recurring = [
  { title: 'Weekly engineering sync', cadence: 'Every Monday', next: 'Dec 21, 2026', project: 'Backend API', active: true },
  { title: 'Monthly product retro', cadence: 'First Friday of month', next: 'Jan 1, 2027', project: 'Guild Sanctuary', active: true },
  { title: 'QA regression sweep', cadence: 'Every 2 weeks', next: 'Dec 28, 2026', project: 'Mobile Application', active: false }
]

const automations = [
  { name: 'Close completed work items', when: 'When state changes to Done', then: 'Archive work item', enabled: true },
  { name: 'Notify assignee about due dates', when: '2 days before due date', then: 'Send notification', enabled: true },
  { name: 'Label production bugs', when: 'When type is Bug', then: 'Add label: production', enabled: false }
]

const withIds = rows => rows.map((row, index) => ({ ...row, id: String(index + 1) }))

// Seed the device once. Relative deadlines become fixed local calendar dates.
export function demoWorkspace(today = new Date()) {
  const items = seedWorkItems.map((item, i) => {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + [0, 1, 3, 4, -1, 15, 2, 8][i])
    return { ...item, due: dateKey(day), subtasks: [], comments: [], relations: [], files: [] }
  })
  return {
    projects: seedProjects, members: withIds(seedMembers), items, pages: withIds(seedPages),
    cycles: withIds(seedCycles).map((row, i) => ({ ...row, project: seedProjects[0].name, goal: '',
      startDate: ['2026-12-16', '2026-12-30', '2026-12-02'][i], endDate: ['2026-12-27', '2027-01-10', '2026-12-13'][i] })),
    modules: withIds(seedModules).map((row, i) => ({ ...row,
      startDate: ['2026-12-10', '2026-12-18', '2026-12-01'][i], endDate: ['2026-12-24', '2027-01-14', '2026-12-22'][i] })),
    releases: withIds(releases).map((row, i) => ({ ...row, targetDate: ['2026-12-30', '2027-01-14', '2027-02-02'][i] })),
    milestones: withIds(milestones).map((row, i) => ({ ...row, status: row.progress === 100 ? 'Completed' : 'In progress', targetDate: ['2026-12-22', '2026-12-24', '2027-01-14', '2027-02-02'][i] })),
    initiatives: withIds(initiatives), roles: withIds(roles),
    integrations: withIds(integrations), notifications: withIds(notifications), audit: withIds(audit),
    fields: withIds(fields), recurring: withIds(recurring), automations: withIds(automations),
    desk: withIds([
      { title: 'Login link is expiring too early', requester: 'Acme Support', status: 'In progress', priority: 'High' },
      { title: 'Can we export our project history?', requester: 'Vax', status: 'New', priority: 'Medium' },
    ]),
    teamspaces: withIds([{ name: 'Product guild' }, { name: 'Engineering' }, { name: 'Operations' }]),
    settings: { name: 'Guild Sanctuary', slug: 'guild-sanctuary', updates: true, lead: 'Guildmaster' },
    views: [], logs: [], timer: null,
  }
}
