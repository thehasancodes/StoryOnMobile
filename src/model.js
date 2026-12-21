import { datedResources, planningDateError } from './planningDates.js';
import { uniqueId } from './ids.js';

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

export const planningLinks = { cycleId: 'cycles', moduleId: 'modules' };

export function planningScope(data, resource, id) {
  const field = Object.keys(planningLinks).find(key => planningLinks[key] === resource);
  const items = field ? data.items.filter(item => item[field] === id) : [];
  const completed = items.filter(item => item.status === 'Done').length;
  return { items, completed, total: items.length, progress: items.length ? Math.round(completed * 100 / items.length) : 0 };
}

function prepareValues(data, resource, id, values, timestamp) {
  if (datedResources.includes(resource)) {
    const previous = id ? data[resource].find(row => row.id === id) : undefined;
    const error = planningDateError(resource, { ...previous, ...values });
    if (error) throw Error(error);
    if (resource === 'milestones' && Object.hasOwn(values, 'progress')) {
      if (values.progress === 100 && previous?.progress !== 100) return { ...values, completedAt: timestamp };
      if (values.progress < 100) return { ...values, completedAt: null };
    }
  }
  if (resource === 'items') return prepareItemValues(data, id, values, timestamp);
  if (resource === 'logs') {
    const projectId = data.items.find(item => item.id === values.item)?.project || '';
    return { ...values, recordedAt: timestamp, projectId };
  }
  return values;
}

function prepareItemValues(data, id, values, timestamp) {
  for (const [field, collection] of Object.entries(planningLinks)) {
    if (values[field] && !data[collection].some(row => row.id === values[field])) throw Error('Missing planning record');
  }
  if (!id) return { ...values, createdAt: timestamp, updatedAt: timestamp, completedAt: values.status === 'Done' ? timestamp : null };
  const previous = data.items.find(row => row.id === id);
  const statusChanged = values.status && previous && values.status !== previous.status;
  return {
    ...values,
    updatedAt: timestamp,
    ...(statusChanged && { completedAt: values.status === 'Done' ? timestamp : null }),
  };
}

// Preserve project-prefixed work-item IDs; other local collections use collision-safe IDs.
function allocateId(data, resource, values, now) {
  const rows = data[resource];
  if (resource !== 'items') return uniqueId(rows, resource + '-', now);
  const project = data.projects.find(row => row.id === values.project);
  if (!project) throw Error('Missing project');
  let count = 143 + rows.length;
  let key;
  do { key = project.key + '-' + count++; } while (rows.some(row => row.id === key));
  return key;
}

function changeResource(data, resource, id, values, operation, now) {
  const rows = data[resource];
  if (operation === 'delete') {
    if (!rows.some(row => row.id === id)) throw Error('Missing record');
    return rows.filter(row => row.id !== id);
  }
  if (resource === 'settings') return { ...rows, ...values };
  if (resource === 'timer') return values;
  if (resource === 'notifications' && id === '*') return rows.map(row => ({ ...row, read: true }));
  if (id) {
    if (!rows.some(row => row.id === id)) throw Error('Missing record');
    return rows.map(row => row.id === id ? { ...row, ...values, id } : row);
  }
  return [{ ...values, id: allocateId(data, resource, values, now) }, ...rows];
}

function recordItemEvent(data, item, previous, timestamp, now) {
  const events = data.itemEvents || [];
  if (previous && previous.status === item.status) return events;
  return [...events, {
    id: uniqueId(events, 'event-', now), itemId: item.id, projectId: item.project,
    cycleId: item.cycleId || '', estimate: Number(item.estimate) || 0, at: timestamp,
    type: previous ? 'status' : 'created', from: previous?.status || null, to: item.status,
  }];
}

function auditEntry(data, resource, id, values, operation, timestamp, now) {
  let action = 'added to ';
  if (operation === 'delete') action = 'removed from ';
  else if (id || !Array.isArray(data[resource])) action = 'updated ';
  return {
    id: uniqueId(data.audit, 'audit-', now), actor: 'Guildmaster', icon: '✦',
    time: new Date(now).toLocaleString(), at: timestamp, category: resource,
    action: action + resource, target: values?.title || values?.name || id || '',
  };
}

// Only the demo service allocates local IDs. The API adapter must use server IDs and versions.
export function applyChange(data, { resource, id, values, operation = 'save' }, now = Date.now()) {
  const mutable = resource === 'settings' || resource === 'timer' ||
    (Array.isArray(data[resource]) && !['audit', 'itemEvents'].includes(resource));
  if (!Object.hasOwn(data, resource) || !mutable) throw Error('Invalid resource');
  if (!['save', 'delete'].includes(operation)) throw Error('Invalid operation');
  if (operation === 'delete' && (!['views', 'items', 'members'].includes(resource) || !id)) throw Error('Deletion is not supported for this resource');

  const timestamp = new Date(now).toISOString();
  const prepared = prepareValues(data, resource, id, values, timestamp);
  const next = changeResource(data, resource, id, prepared, operation, now);
  const updated = { ...data, [resource]: next };
  if (resource === 'items' && operation !== 'delete') {
    const previous = id ? data.items.find(row => row.id === id) : null;
    const item = id ? next.find(row => row.id === id) : next[0];
    updated.itemEvents = recordItemEvent(data, item, previous, timestamp, now);
  }
  if (resource === 'items' && operation === 'delete') {
    updated.items = next.map(item => ({ ...item, relations: item.relations.filter(key => key !== id) }));
  }
  if (resource === 'logs' && prepared.fromTimer) updated.timer = null;
  const entry = auditEntry(data, resource, id, prepared, operation, timestamp, now);
  return { ...updated, audit: [entry, ...data.audit].slice(0, 100) };
}
