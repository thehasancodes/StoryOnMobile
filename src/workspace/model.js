export const statuses = ['Backlog', 'Todo', 'In Progress', 'Done'];

// Local dates avoid moving a deadline across midnight when the device changes time zones.
export function dateKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

function deadlineLabels(today) {
  const tomorrow = new Date(today + 'T12:00:00');
  tomorrow.setDate(tomorrow.getDate() + 1);
  const labels = new Map([[today, 'Today'], [dateKey(tomorrow), 'Tomorrow']]);
  let formatter;
  return value => {
    if (!value) return 'No deadline';
    if (!labels.has(value)) {
      const date = new Date(value + 'T12:00:00');
      if (!Number.isFinite(date.getTime())) return 'No deadline';
      formatter ??= new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
      labels.set(value, formatter.format(date));
    }
    return labels.get(value);
  };
}

// One projection for project cards, the dashboard, analytics and quest rows.
export function summarize({ items, projects, members, analytics = undefined }, today = dateKey(new Date())) {
  const dueLabel = deadlineLabels(today);
  const byOwner = new Map();
  const groups = new Map(projects.map(p => [p.id, { ...p, quests: 0, done: 0, avatars: [] }]));
  let completed = 0;
  const tasks = items.map(item => {
    const project = groups.get(item.project);
    const done = item.status === 'Done';
    if (done) completed++;
    if (project) {
      project.quests++;
      if (done) project.done++;
      if (!byOwner.has(item.assignee)) byOwner.set(item.assignee, new Set());
      byOwner.get(item.assignee).add(project);
    }
    const deadline = dueLabel(item.due);
    return { ...item, done, deadline, projectKey: project?.key, projectName: project?.name, tone: item.priority.toLowerCase(),
      meta: [project?.name, deadline].filter(Boolean).join(' · ') };
  });
  let activeMembers = 0;
  for (const member of members) {
    if (member.status === 'active') activeMembers++;
    const owned = byOwner.get(member.name);
    if (!owned) continue;
    for (const project of owned) if (project.avatars.length < 3) project.avatars.push(member.avatar);
  }
  // StoryOn caps work-items at 1,000. Use the full workspace and project totals.
  const metrics = new Map(analytics?.projects.map(row => [row.id, row]));
  const campaigns = Array.from(groups.values(), p => {
    const metric = metrics.get(p.id);
    const quests = metric?.created ?? p.quests;
    const done = metric?.completed ?? p.done;
    return {
      ...p, quests, done, completed: done + ' of ' + quests + ' completed',
      progress: metric?.progress ?? p.progress ?? (quests ? Math.round(100 * done / quests) : 0),
    };
  });
  return { tasks, campaigns, activeMembers, completed: analytics?.completed ?? completed, remaining: analytics?.active ?? items.length - completed };
}

export function firstMatching(items, limit, matches) {
  const rows = [];
  for (const item of items) {
    if (matches(item)) rows.push(item);
    if (rows.length === limit) break;
  }
  return rows;
}

export function transition(item, status) {
  return { status, previous: status === 'Done' ? item.status : undefined };
}

export const planningLinks = { cycleId: 'cycles', moduleId: 'modules' };
