export const statuses = ['Backlog', 'Todo', 'In Progress', 'Done'];

// Local dates avoid moving a deadline across midnight when the device changes time zones.
export function dateKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

export function dueLabel(value) {
  if (!value) return 'No deadline';
  const today = new Date();
  if (value === dateKey(today)) return 'Today';
  today.setDate(today.getDate() + 1);
  if (value === dateKey(today)) return 'Tomorrow';
  return new Date(value + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// One projection for project cards, the dashboard, analytics and quest rows.
export function summarize({ items, projects, members, analytics = undefined }) {
  const groups = new Map(projects.map(p => [p.id, { ...p, quests: 0, done: 0, owners: new Set() }]));
  let completed = 0;
  const tasks = items.map(item => {
    const project = groups.get(item.project);
    const done = item.status === 'Done';
    if (done) completed++;
    if (project) {
      project.quests++;
      if (done) project.done++;
      project.owners.add(item.assignee);
    }
    return { ...item, done, projectKey: project?.key, tone: item.priority.toLowerCase(),
      meta: [project?.name, dueLabel(item.due)].filter(Boolean).join(' · ') };
  });
  // StoryOn caps work-items at 1,000. Use the full workspace and project totals.
  const metrics = new Map(analytics?.projects.map(row => [row.id, row]));
  const campaigns = Array.from(groups.values(), p => {
    const metric = metrics.get(p.id);
    const quests = metric?.created ?? p.quests;
    const done = metric?.completed ?? p.done;
    return {
      ...p, quests, done, completed: done + ' of ' + quests + ' completed',
      progress: metric?.progress ?? p.progress ?? (quests ? Math.round(100 * done / quests) : 0),
      avatars: members.filter(m => p.owners.has(m.name)).slice(0, 3).map(m => m.avatar),
    };
  });
  return { tasks, campaigns, completed: analytics?.completed ?? completed, remaining: analytics?.active ?? items.length - completed };
}

export function matches(item, rules, projects) {
  return rules.every(({ field, operator, value }) => {
    const raw = field === 'project' ? projects.find(p => p.id === item.project)?.name : item[field];
    const target = value.trim().toLowerCase();
    const fields = [raw].flat().map(v => String(v ?? '').toLowerCase());
    if (operator === 'is empty') return !fields.some(Boolean);
    if (operator === 'contains') return fields.some(v => v.includes(target));
    return operator === 'is' ? fields.includes(target) : !fields.includes(target);
  });
}

export function transition(item, status) {
  return { status, previous: status === 'Done' ? item.status : undefined };
}

export const planningLinks = { cycleId: 'cycles', moduleId: 'modules' };
