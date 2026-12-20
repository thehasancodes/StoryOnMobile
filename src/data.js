export const projects = [
  { name: 'Website Redesign', icon: '🌐', quests: 8, description: "Refreshing the guild's online home", progress: 75, completed: '6 of 8 completed', avatars: ['🧝', '🧙', '🧚'], color: 'mint' },
  { name: 'Mobile Application', icon: '📱', quests: 12, description: 'Taking the guild on the go', progress: 48, completed: '5 of 12 completed', avatars: ['🧙', '🛡️', '🧙‍♀️'], color: 'gold' },
  { name: 'Backend API', icon: '⚙️', quests: 10, description: 'Forging the engine room', progress: 90, completed: '9 of 10 completed', avatars: ['🧙', '🧙‍♀️'], color: 'purple' },
];

export const initialMembers = [
  { name: 'Althaea', role: 'Frontend', status: 'Online', avatar: '🧝', tone: '#ffe4aa' },
  { name: 'Thorin', role: 'Backend', status: 'Online', avatar: '🧙', tone: '#ffe7a8' },
  { name: 'Vax', role: 'QA', status: 'Away', avatar: '🧚', tone: '#e8d8ff' },
];

export const initialTasks = [
  { id: 't1', title: 'Fix login authentication', meta: 'Website Redesign · Today', priority: 'HIGH', tone: 'high' },
  { id: 't2', title: 'Review landing page design', meta: 'Website Redesign · Tomorrow', priority: 'MED', tone: 'medium' },
  { id: 't3', title: 'Update API documentation', meta: 'Backend API · Dec 23', priority: 'LOW', tone: 'low' },
  { id: 't4', title: 'Test push notifications', meta: 'Mobile Application · Dec 24', priority: 'MED', tone: 'medium' },
];

export const BASE_REMAINING = 12;
export const BASE_COMPLETED = 28;
