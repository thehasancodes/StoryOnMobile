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
    case 'initiatives': return { name: values.name, description: values.description || '', owner_id: member(values.owner),
      project_ids: (values.projectIds || []).map(id => reference(data.projects, id)) };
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

export function fromApi(resource, row) {
  if (!row?.id) throw Error('Invalid StoryOn record');
  if (resource === 'pages') return { ...row, preview: row.body ?? row.preview ?? '' };
  if (resource === 'items') {
    if (typeof row.priority !== 'string' || !Array.isArray(row.labels)) throw Error('Invalid work item');
    return { ...row, type: row.item_type ?? row.type, due: row.due || '', comments: [], subtasks: [] };
  }
  if (resource === 'comments') return { ...row, text: row.body, at: displayTime(row.created_at) };
  if (resource === 'subtasks') return { ...row, done: row.completed };
  if (resource === 'notifications') return { ...row, text: row.body, time: displayTime(row.created_at), icon: row.kind === 'mention' ? '\u{1F4AC}' : '\u2726' };
  if (resource === 'members') return { ...row, online: row.status === 'active', avatar: '\u2726', tone: 'mint' };
  if (resource === 'milestones') return { ...row, targetDate: row.date || '' };
  return row;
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
      return fromApi(resource, await api.call('create' + operation, { body: createPayload(resource, values, data) }));
    },
    async updateDescription(id, description) { return fromApi('items', await api.call('updateItem', { params: { id }, body: { description } })); },
    moveItem: (id, status) => api.call('moveItem', { params: { id }, body: { status } }),
    deleteItem: id => api.call('deleteItem', { params: { id } }),
    deleteMember: id => api.call('deleteMember', { params: { id } }),
    updatePage: (id, values) => api.call('updatePage', { params: { id }, body: { title: values.title, body: values.preview } }),
    readNotification: id => api.call(id === '*' ? 'readAllNotifications' : 'readNotification', { params: { id } }),
    async analytics() {
      const metrics = await api.call('analytics');
      if (!Array.isArray(metrics?.projects) || !['created', 'completed', 'active', 'points', 'average_lead_days']
        .every(field => Number.isFinite(metrics[field]))) throw Error('Invalid analytics response');
      return metrics;
    },
    async itemDetails(id) {
      const [comments, subtasks] = await Promise.all([
        api.call('listComments', { params: { id } }), api.call('listSubtasks', { params: { id } }),
      ]);
      return { comments: comments.map(row => fromApi('comments', row)), subtasks: subtasks.map(row => fromApi('subtasks', row)) };
    },
    addComment: (id, text) => api.call('createComment', { params: { id }, body: { body: text } }),
    addSubtask: (id, title) => api.call('createSubtask', { params: { id }, body: { title } }),
    toggleSubtask: (id, done) => api.call('updateSubtask', { params: { id }, body: { completed: done } }),
  };
}
