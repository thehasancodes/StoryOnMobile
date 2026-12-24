import { statuses, dateKey, planningLinks, transition } from '../workspace/model.js';
import { planningDateError } from './planningDates.js';

// New and edit share input definitions. Only fields listed here can be edited.
export const forms = {
  projects: ['project', { name: 'Project name', description: 'Description' }],
  items: ['work item', { title: 'Title', description: 'Description', project: 'Project', type: 'Type', status: 'Status',
    priority: 'Priority', assignee: 'Assignee', labels: 'Labels, comma separated', estimate: 'Points', due: 'Deadline (YYYY-MM-DD)',
    cycleId: 'Cycle', moduleId: 'Module' }],
  pages: ['page', { title: 'Page title', category: 'Category', preview: 'Page content · Markdown' }],
  cycles: ['cycle', { name: 'Cycle name', project: 'Project', goal: 'Goal', startDate: 'Start date (YYYY-MM-DD)', endDate: 'End date (YYYY-MM-DD)', status: 'Status' }],
  modules: ['module', { name: 'Module name', project: 'Project', lead: 'Lead', description: 'Description', startDate: 'Start date (YYYY-MM-DD)', endDate: 'End date (YYYY-MM-DD)' }],
  milestones: ['milestone', { title: 'Milestone', project: 'Project', targetDate: 'Target date (YYYY-MM-DD)', status: 'Status' }],
  initiatives: ['initiative', { name: 'Initiative', owner: 'Owner', description: 'Description' }],
};

export function editorOptions(kind, data, projects, projectId = undefined, editing = false) {
  if (kind === 'pages' || kind === 'projects') return {};
  const links = kind === 'items' && !editing;
  const selected = links && projects.find(p => p.id === projectId);
  const people = !editing && ['items', 'modules', 'initiatives'].includes(kind) && ['Unassigned', ...data.members.filter(m => !m.status || m.status === 'active').map(m => [m.id, m.email ? m.name + ' · ' + m.email : m.name])];
  return {
    ...links && Object.fromEntries(Object.entries(planningLinks).map(([field, collection]) =>
      [field, [['', 'Unassigned'], ...data[collection]
        .filter(row => !selected || row.project === selected.name)
        .map(row => [row.id, row.name])]])),
    project: !editing && kind !== 'initiatives' && projects.map(p => [p.id, p.key ? p.key + ' · ' + p.name : p.name]),
    assignee: people, lead: people, owner: people, priority: ['High', 'Medium', 'Low'],
    type: ['Task', 'Bug', 'Story'],
    status: kind === 'milestones' ? ['Planned', 'In progress', 'Completed'] :
      kind === 'cycles' ? ['Upcoming', 'Current', 'Paused', 'Completed'] : statuses,
  };
}

export function initialEditorValues(kind, record, params, projects) {
  if (record) return { ...record, ...(record.labels && { labels: record.labels.join(', ') }) };
  const defaults = {
    items: { type: 'Task', assignee: 'Unassigned', status: statuses.includes(String(params.status)) ? params.status : 'Todo',
      priority: 'Medium', estimate: '', due: params.day || '', project: projects.find(p => p.id === params.project)?.id || projects[0]?.id,
      subtasks: [], comments: [], relations: [], files: [], cycleId: '', moduleId: '' },
    projects: { color: 'mint', icon: '✨', name: params.template || '' },
    pages: { icon: '📝', category: 'Wiki', author: 'Guildmaster' },
    cycles: { status: 'Upcoming', progress: 0, project: projects[0]?.id || '' },
    modules: { progress: 0, project: projects[0]?.id || '', lead: 'Unassigned' },
    milestones: { status: 'In progress', progress: 0, project: projects[0]?.id || '' },
    initiatives: { owner: 'Unassigned', projectIds: [] },
  };
  return { ...defaults[kind] };
}

const numericFields = new Set(['estimate', 'progress']);
const optionalFields = new Set([
  'description', 'goal', 'preview', 'labels', 'due', 'startDate', 'endDate', 'targetDate', 'options', ...Object.keys(planningLinks),
]);
const invalid = error => ({ error, values: null });

export function editableFields(kind) {
  const keys = { pages: ['title', 'preview'], cycles: ['name', 'status', 'goal'],
    items: ['title', 'description', 'type', 'status', 'priority', 'labels', 'estimate', 'due'] }[kind];
  return keys ? Object.fromEntries(keys.map(key => [key, forms[kind][1][key]])) : null;
}

// Compare the original inputs, not the normalized payload. Never send untouched fields.
export function editedValues(initial, form, latest, values) {
  const patch = {};
  for (const key of Object.keys(values)) {
    if (key === 'previous' || form[key] === initial[key]) continue;
    if (initial[key] !== latest[key] && form[key] !== latest[key]) return null;
    patch[key] = values[key];
  }
  return patch;
}

export function prepareEditorValues(kind, form, record, data, selectedFields = undefined) {
  const fields = selectedFields || forms[kind][1];
  // Existing records send just editable fields, preserving comments and files added elsewhere.
  const values = record ? Object.fromEntries(Object.keys(fields).map(key => [key, form[key]])) : { ...form };
  for (const [key, label] of Object.entries(fields)) {
    if (key !== 'preview' && typeof values[key] === 'string') values[key] = values[key].trim();
    if (numericFields.has(key)) {
      if (key === 'estimate' && (values[key] == null || values[key] === '')) {
        values[key] = null;
        continue;
      }
      const n = Number(values[key]);
      if (key === 'estimate' && (!Number.isInteger(n) || n > 2147483647)) return invalid('Invalid ' + label);
      if (!Number.isFinite(n) || n < 0 || (key === 'progress' && n > 100)) return invalid('Invalid ' + label);
      values[key] = n;
    } else if (!values[key] && !optionalFields.has(key)) {
      return invalid(label + ' is required.');
    }
  }
  const dateError = planningDateError(kind, values);
  if (dateError) return invalid(dateError);
  if (kind === 'items') {
    if (values.due && (!/^\d{4}-\d{2}-\d{2}$/.test(values.due) ||
      dateKey(new Date(values.due + 'T12:00:00')) !== values.due)) return invalid('Enter a real date as YYYY-MM-DD.');
    values.labels = (values.labels || '').split(',').map(v => v.trim()).filter(Boolean);
    if (record && record.status !== values.status) Object.assign(values, transition(record, values.status));
  }
  // The API uses COALESCE for these updates, so null would silently keep the old value.
  if (kind === 'items' && record && selectedFields) {
    if (record.due && !values.due) return invalid('Choose a replacement deadline. The server cannot clear an existing date.');
    if (record.estimate != null && values.estimate == null) return invalid('Choose a replacement estimate. The server cannot clear existing points.');
  }
  if (kind === 'cycles' && record && !Object.hasOwn(record, 'goal') && !values.goal) delete values.goal;
  if (kind === 'initiatives') {
    values.projectIds = [...new Set(form.projectIds || [])];
    const ids = new Set(data.projects.map(project => project.id));
    if (values.projectIds.some(id => !ids.has(id))) return invalid('Choose existing projects.');
  }
  if (kind === 'projects') {
    if (!record) {
      const base = values.name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'NEW';
      let key = base, suffix = 1;
      const keys = new Set(data.projects.map(project => project.key));
      while (keys.has(key)) key = base + suffix++;
      values.key = key;
    }
  }
  return { error: '', values };
}
