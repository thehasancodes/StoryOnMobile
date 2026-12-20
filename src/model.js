import { datedResources, planningDateError } from './planningDates.js';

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
export function summarize({ items, projects, members }) {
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
    return { ...item, done, tone: item.priority.toLowerCase(),
      meta: [project?.name, dueLabel(item.due)].filter(Boolean).join(' · ') };
  });
  const campaigns = Array.from(groups.values(), p => ({
    ...p, completed: p.done + ' of ' + p.quests + ' completed',
    progress: p.quests ? Math.round(100 * p.done / p.quests) : 0,
    avatars: members.filter(m => p.owners.has(m.name)).slice(0, 3).map(m => m.avatar),
  }));
  return { tasks, campaigns, completed, remaining: items.length - completed };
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

export const planningLinks = { cycleId: 'cycles', moduleId: 'modules', releaseId: 'releases' };

export function planningScope(data, resource, id) {
  const field = Object.keys(planningLinks).find(key => planningLinks[key] === resource);
  const items = field ? data.items.filter(item => item[field] === id) : [];
  const completed = items.filter(item => item.status === 'Done').length;
  return { items, completed, total: items.length, progress: items.length ? Math.round(completed * 100 / items.length) : 0 };
}

// Only the demo service allocates local IDs. The API adapter must use server IDs and versions.
export function applyChange(data, { resource, id, values }, now = Date.now()) {
  if (datedResources.includes(resource)) {
    const previous = id ? data[resource].find(row => row.id === id) : undefined;
    const error = planningDateError(resource, { ...previous, ...values });
    if (error) throw Error(error);
    if (resource === 'milestones' && Object.hasOwn(values, 'progress')) {
      if (values.progress === 100 && previous?.progress !== 100) values = { ...values, completedAt: new Date(now).toISOString() };
      else if (values.progress < 100) values = { ...values, completedAt: null };
    }
  }
  if (resource === 'items') {
    for (const [field, collection] of Object.entries(planningLinks)) {
      if (values[field] && !data[collection].some(row => row.id === values[field])) throw Error('Missing planning record');
    }
  }
  const rows = data[resource];
  let next;
  if (resource === 'settings') next = { ...rows, ...values };
  else if (resource === 'timer') next = values;
  else if (resource === 'notifications' && id === '*') next = rows.map(n => ({ ...n, read: true }));
  else if (id) {
    if (!rows.some(row => row.id === id)) throw Error('Missing record');
    next = rows.map(row => row.id === id ? { ...row, ...values, id } : row);
  } else {
    let key = String(now);
    while (rows.some(row => row.id === key)) key += '-1';
    if (resource === 'items') {
      const project = data.projects.find(p => p.id === values.project);
      if (!project) throw Error('Missing project');
      let count = 143 + rows.length;
      do { key = project.key + '-' + count++; } while (rows.some(row => row.id === key));
    }
    next = [{ ...values, id: key }, ...rows];
  }
  const updated = { ...data, [resource]: next };
  if (resource === 'logs' && values.fromTimer) updated.timer = null;
  const entry = { id: String(now), actor: 'Guildmaster', icon: '✦', time: new Date(now).toLocaleString(),
    action: (id || !Array.isArray(rows) ? 'updated ' : 'added to ') + resource,
    target: values?.title || values?.name || id || '' };
  return { ...updated, audit: [entry, ...data.audit].slice(0, 100) };
}
