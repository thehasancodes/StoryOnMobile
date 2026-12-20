import { statuses } from './data.js';
import { dateKey, planningLinks, transition } from './model.js';
import { planningDateError } from './planningDates.js';
import { validateCustomValues } from './workFeatures.js';

// New and edit share input definitions. Only fields listed here can be edited.
export const forms = {
  projects: ['project', { name: 'Project name', key: 'Project key', description: 'Description' }],
  items: ['work item', { title: 'Title', description: 'Description', project: 'Project', type: 'Type', status: 'Status',
    priority: 'Priority', assignee: 'Assignee', labels: 'Labels, comma separated', estimate: 'Points', due: 'Deadline (YYYY-MM-DD)',
    cycleId: 'Cycle', moduleId: 'Module', releaseId: 'Release' }],
  pages: ['page', { title: 'Page title', category: 'Category', preview: 'Page content · Markdown' }],
  cycles: ['cycle', { name: 'Cycle name', startDate: 'Start date (YYYY-MM-DD)', endDate: 'End date (YYYY-MM-DD)', status: 'Status' }],
  modules: ['module', { name: 'Module name', project: 'Project', lead: 'Lead', startDate: 'Start date (YYYY-MM-DD)', endDate: 'End date (YYYY-MM-DD)' }],
  releases: ['release', { name: 'Release name', targetDate: 'Target date (YYYY-MM-DD)' }],
  milestones: ['milestone', { title: 'Milestone', project: 'Project', targetDate: 'Target date (YYYY-MM-DD)', progress: 'Progress (%)' }],
  initiatives: ['initiative', { name: 'Initiative', owner: 'Owner' }],
  roles: ['role', { name: 'Role name', access: 'Access summary' }],
  fields: ['property', { name: 'Property name', type: 'Type', used: 'Applies to', options: 'Dropdown options, comma separated' }],
  recurring: ['recurring item', { title: 'Title', cadence: 'Schedule', project: 'Project', next: 'Next date' }],
  automations: ['rule', { name: 'Rule name', when: 'When', then: 'Action' }],
  desk: ['request', { title: 'Subject', requester: 'Requester', priority: 'Priority', status: 'Queue' }],
  teamspaces: ['teamspace', { name: 'Teamspace name' }],
};

export function editorOptions(kind, data, projects) {
  const people = ['Guildmaster', ...data.members.map(m => m.name)];
  return {
    ...Object.fromEntries(Object.entries(planningLinks).map(([field, collection]) =>
      [field, [['', 'Unassigned'], ...data[collection].map(row => [row.id, row.name])]])),
    project: projects.map(p => [kind === 'items' ? p.id : p.name, p.name]),
    assignee: people, lead: people, owner: people, priority: ['High', 'Medium', 'Low'],
    type: kind === 'fields' ? ['Text', 'Dropdown', 'Number', 'Release'] : ['Task', 'Bug', 'Story'],
    category: ['Wiki', 'Project page', 'Team notes'],
    status: kind === 'desk' ? ['New', 'In progress', 'Waiting', 'Resolved'] :
      kind === 'cycles' ? ['Upcoming', 'Current', 'Completed'] : statuses,
  };
}

export function initialEditorValues(kind, record, params, projects) {
  if (record) return { ...record, ...(record.labels && { labels: record.labels.join(', ') }) };
  const defaults = {
    items: { type: 'Task', assignee: 'Guildmaster', status: statuses.includes(String(params.status)) ? params.status : 'Todo',
      priority: 'Medium', estimate: 3, due: params.day || '', project: projects.find(p => p.id === params.project)?.id || projects[0]?.id,
      subtasks: [], comments: [], relations: [], files: [], cycleId: '', moduleId: '', releaseId: '' },
    projects: { color: 'mint', icon: '✨', name: params.template || '' },
    pages: { icon: '📝', category: 'Wiki', author: 'Guildmaster' },
    desk: { status: 'New', priority: 'Medium' }, cycles: { status: 'Upcoming', progress: 0 },
    modules: { progress: 0 }, releases: { progress: 0 },
    fields: { type: 'Text', used: 'All work items' },
  };
  return { ...defaults[kind] };
}

const numericFields = new Set(['estimate', 'progress']);
const optionalFields = new Set([
  'description', 'preview', 'labels', 'due', 'startDate', 'endDate', 'targetDate', 'options', ...Object.keys(planningLinks),
]);
const invalid = error => ({ error, values: null });

export function prepareEditorValues(kind, form, record, data) {
  const fields = forms[kind][1];
  // Existing records send just editable fields, preserving comments and files added elsewhere.
  const values = record ? Object.fromEntries(Object.keys(fields).map(key => [key, form[key]])) : { ...form };
  for (const [key, label] of Object.entries(fields)) {
    if (typeof values[key] === 'string') values[key] = values[key].trim();
    if (numericFields.has(key)) {
      const n = Number(values[key] || 0);
      if (!Number.isFinite(n) || n < 0 || (key === 'progress' && n > 100)) return invalid('Invalid ' + label);
      values[key] = n;
    } else if (!values[key] && !optionalFields.has(key)) {
      return invalid(label + ' is required.');
    }
  }
  const dateError = planningDateError(kind, values);
  if (dateError) return invalid(dateError);
  if (kind === 'items') {
    const customError = validateCustomValues(data.fields, form.type, form.customValues || {}, data);
    if (customError) return invalid(customError);
    values.customValues = form.customValues || {};
    if (values.due && (!/^\d{4}-\d{2}-\d{2}$/.test(values.due) ||
      dateKey(new Date(values.due + 'T12:00:00')) !== values.due)) return invalid('Enter a real date as YYYY-MM-DD.');
    values.labels = (values.labels || '').split(',').map(v => v.trim()).filter(Boolean);
    if (record && record.status !== values.status) Object.assign(values, transition(record, values.status));
  }
  if (kind === 'initiatives') {
    values.projectIds = [...new Set(form.projectIds || [])];
    if (values.projectIds.some(id => !data.projects.some(project => project.id === id))) return invalid('Choose existing projects.');
  }
  if (kind === 'projects') {
    values.key = values.key.toUpperCase();
    if (!/^[A-Z0-9]{1,10}$/.test(values.key) || data.projects.some(p => p.id !== record?.id && p.key === values.key))
      return invalid('Choose a unique key with 1–10 letters or digits.');
  }
  if (kind === 'pages') values.updated = new Date().toLocaleDateString();
  return { error: '', values };
}
