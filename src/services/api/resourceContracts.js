// Editors use server IDs. Resolve older name selections only if unambiguous.
function reference(rows, value, optional = false) {
  if (optional && (!value || value === 'Unassigned')) return null;
  if (rows.some(row => row.id === value)) return value;
  const matches = rows.filter(row => row.name === value);
  if (matches.length !== 1) throw Error('Choose a unique existing project or member.');
  return matches[0].id;
}
export function createPayload(resource, values, data) {
  const project = () => reference(data.projects, values.project);
  const member = value => reference(data.members, value, true);
  const dates = () => ({ start_date: values.startDate || null, end_date: values.endDate || null });
  switch (resource) {
    case 'projects': return { name: values.name, key: values.key, description: values.description || '', icon: values.icon || '\u2726', color: values.color || 'mint' };
    case 'items': return { project_id: project(), title: values.title, description: values.description || '', item_type: values.type,
      status: values.status, priority: values.priority, estimate: values.estimate === '' || values.estimate == null ? null : Number(values.estimate),
      due_date: values.due || null, labels: values.labels || [], assignee_id: member(values.assignee),
      cycle_id: values.cycleId || null, module_id: values.moduleId || null };
    case 'cycles': return { project_id: project(), name: values.name, ...dates(), status: values.status, goal: values.goal || '' };
    case 'modules': return { project_id: project(), name: values.name, ...dates(), lead_id: member(values.lead), description: values.description || '' };
    case 'pages': return { title: values.title, body: values.preview || '', category: values.category || 'Wiki' };
    case 'milestones': return { project_id: project(), title: values.title, target_date: values.targetDate || null, status: values.status };
    case 'initiatives': {
      const ids = new Set(data.projects.map(project => project.id));
      return { name: values.name, description: values.description || '', owner_id: member(values.owner),
        project_ids: (values.projectIds || []).map(id => ids.has(id) ? id : reference(data.projects, id)) };
    }
    case 'members': return { email: values.email.trim().toLowerCase(), role: values.role };
    default: throw Error('Unsupported StoryOn resource');
  }
}

// PostgreSQL timestamps may have a space, microseconds and a short UTC offset.
function displayTime(value) {
  if (!value) return '';
  const iso = value.replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1').replace(/(T[\d:.]+)([+-]\d{2})$/, '$1$2:00');
  const time = new Date(iso);
  return Number.isFinite(time.getTime()) ? time.toLocaleString() : value;
}

const requiredText = {
  projects: ['name'], items: ['title', 'status', 'priority', 'project'], pages: ['title'],
  members: ['name', 'role', 'status'], comments: ['body'], subtasks: ['title'],
  notifications: ['title', 'body'], cycles: ['name'], modules: ['name'], milestones: ['title'], initiatives: ['name'],
};
const textFields = ['name', 'key', 'title', 'status', 'role', 'description', 'avatar', 'icon', 'color', 'assignee',
  'email', 'author', 'created_at', 'updated', 'category', 'body', 'preview', 'project', 'due', 'date', 'dates',
  'lead', 'owner', 'item_type', 'type', 'goal'];
const numericFields = ['total', 'estimate', 'active_quests', 'points', 'members', 'items', 'projects', 'progress'];
const validId = row => typeof row?.id === 'string' && !!row.id.trim();
const validProgress = n => Number.isFinite(n) && n >= 0 && n <= 100;

export function fromApi(resource, row) {
  if (!validId(row)) throw Error('Invalid StoryOn record');
  if (resource === 'items' && (!Array.isArray(row.labels) || !row.labels.every(label => typeof label === 'string')
      || typeof row.priority !== 'string')) throw Error('Invalid work item');
  if (requiredText[resource].some(key => typeof row[key] !== 'string') ||
      textFields.some(key => row[key] != null && typeof row[key] !== 'string') ||
      numericFields.some(key => row[key] != null && !Number.isFinite(row[key])) ||
      (row.progress != null && !validProgress(row.progress)) ||
      (resource === 'cycles' && ![row.completed, row.total, row.progress].every(Number.isFinite)) ||
      (resource === 'subtasks' && typeof row.completed !== 'boolean') ||
      (resource === 'notifications' && typeof row.read !== 'boolean')) throw Error('Invalid StoryOn record');
  if (resource === 'pages') return { ...row, preview: row.body ?? row.preview ?? '' };
  if (resource === 'items') {
    return { ...row, type: row.item_type ?? row.type, due: row.due || '', comments: [], subtasks: [] };
  }
  if (resource === 'comments') return { ...row, text: row.body, at: displayTime(row.created_at) };
  if (resource === 'subtasks') return { ...row, done: row.completed };
  if (resource === 'notifications') return { ...row, text: row.body, time: displayTime(row.created_at), icon: row.kind === 'mention' ? '\u{1F4AC}' : '\u2726' };
  if (resource === 'members') return { ...row, avatar: row.avatar || '🧝' };
  if (resource === 'milestones') return { ...row, targetDate: row.date || '' };
  return row;
}

// A malformed success reply cannot establish whether a create was persisted.
async function confirmedRow(resource, response) {
  try { return fromApi(resource, await response); }
  catch (error) {
    if (!error.status || error.status < 400 || error.status >= 500) error.outcomeUnknown = true;
    throw error;
  }
}

// A network failure in one read must never mask a permission failure in another.
export async function readTogether(reads) {
  const results = await Promise.allSettled(reads);
  const denied = results.find(r => r.status === 'rejected' && [401, 403].includes(r.reason?.status));
  if (denied?.status === 'rejected') throw denied.reason;
  return results.map(result => {
    if (result.status === 'rejected') throw result.reason;
    return result.value;
  });
}

export function createResourceService(api) {
  const operations = { projects: 'Project', items: 'Item', members: 'Member', cycles: 'Cycle', modules: 'Module', pages: 'Page', milestones: 'Milestone', initiatives: 'Initiative' };
  return {
    async list(resource, signal) {
      const suffix = resource === 'notifications' ? 'Notifications' : operations[resource] && operations[resource] + 's';
      if (!suffix) throw Error('Unsupported StoryOn resource');
      const rows = await api.call('list' + suffix, { signal });
      if (!Array.isArray(rows)) throw Error('Expected a resource list');
      return rows.map(row => fromApi(resource, row));
    },
    async create(resource, values, data) {
      const operation = operations[resource];
      if (!operation) throw Error('Unsupported StoryOn resource');
      return confirmedRow(resource, api.call('create' + operation, { body: createPayload(resource, values, data) }));
    },
    moveItem: (id, status) => api.call('moveItem', { params: { id }, body: { status } }),
    updatePage: (id, values) => api.call('updatePage', { params: { id }, body: { title: values.title, body: values.preview } }),
    readNotification: id => api.call(id === '*' ? 'readAllNotifications' : 'readNotification', { params: { id } }),
    async analytics(signal = undefined) {
      const metrics = await api.call('analytics', { signal });
      if (!Array.isArray(metrics?.projects) || !metrics.projects.every(row => validId(row) &&
        typeof row.name === 'string' && validProgress(row.progress) && Number.isFinite(row.created) && Number.isFinite(row.completed)) ||
        !['created', 'completed', 'active', 'points', 'average_lead_days']
        .every(field => Number.isFinite(metrics[field]))) throw Error('Invalid analytics response');
      return metrics;
    },
    async itemDetails(id, signal = undefined) {
      const [comments, subtasks] = await readTogether([
        api.call('listComments', { params: { id }, signal }), api.call('listSubtasks', { params: { id }, signal }),
      ]);
      if (!Array.isArray(comments) || !Array.isArray(subtasks)) throw Error('Invalid item details');
      return { comments: comments.map(row => fromApi('comments', row)), subtasks: subtasks.map(row => fromApi('subtasks', row)) };
    },
    addComment: (id, text) => confirmedRow('comments', api.call('createComment', { params: { id }, body: { body: text } })),
    addSubtask: (id, title) => confirmedRow('subtasks', api.call('createSubtask', { params: { id }, body: { title } })),
    toggleSubtask: (id, done) => confirmedRow('subtasks', api.call('updateSubtask', { params: { id }, body: { completed: done } })),
  };
}
