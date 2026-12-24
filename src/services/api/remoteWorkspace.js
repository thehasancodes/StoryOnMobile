import { createResourceService } from './resourceContracts.js';

const collections = ['projects', 'items', 'members', 'cycles', 'modules', 'pages', 'milestones', 'initiatives', 'notifications'];
export const emptyWorkspace = () => ({ projects: [], items: [], members: [], cycles: [], modules: [], pages: [], milestones: [], initiatives: [], notifications: [], settings: { name: 'StoryOn' } });

const screenResources = {
  Home: ['items', 'projects', 'members', 'cycles', 'analytics', 'notifications'],
  Projects: ['projects', 'items', 'analytics'], 'Work items': ['items', 'projects'],
  Search: ['items', 'projects', 'pages'], Board: ['items'], Calendar: ['items'],
  Cycles: ['cycles', 'items'], Modules: ['modules'], Milestones: ['milestones'],
  Initiatives: ['initiatives'], Pages: ['pages'], Page: ['pages'],
  Analytics: ['analytics'], Team: ['members'], Notifications: ['notifications'],
};

export function mergeItemDetails(rows, previous, keepFreshId = null) {
  const loaded = new Map();
  for (const item of previous) if (item.detailsLoaded) loaded.set(item.id, item);
  if (!loaded.size) return rows;
  return rows.map(row => {
    const old = loaded.get(row.id);
    if (!old || (row.id === keepFreshId && row.detailsLoaded)) return row;
    return { ...row, comments: old.comments, subtasks: old.subtasks, detailsLoaded: true };
  });
}

export function createRemoteWorkspace(api) {
  const resources = createResourceService(api);
  const updated = new Map();
  const failed = new Map();
  const staleAfter = 5 * 60 * 1000;
  const retryAfter = 30000;
  async function read(keys, signal) {
    const results = await Promise.allSettled(keys.map(key =>
      key === 'analytics' ? resources.analytics(signal) : resources.list(key, signal)));
    if (signal?.aborted) throw Error('Read cancelled');
    const patch = {};
    const errors = [];
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') patch[keys[index]] = result.value;
      else errors.push(result.reason);
    });
    if (errors.length) {
      for (const key of keys) failed.set(key, Date.now());
      throw errors.find(error => [401, 403].includes(error.status)) || errors[0];
    }
    // An item-only read can make otherwise fresh dashboard aggregates obsolete.
    if (keys.includes('items')) {
      for (const key of ['analytics', 'cycles', 'members', 'projects']) updated.delete(key);
    }
    for (const key of keys) {
      updated.set(key, Date.now());
      failed.delete(key);
    }
    return patch;
  }

  async function refreshScreen(title, automatic = false, signal = undefined) {
    const now = Date.now();
    const keys = (screenResources[title] || []).filter(key => !automatic ||
      (failed.has(key) ? now - failed.get(key) >= retryAfter : !updated.has(key) || now - updated.get(key) >= staleAfter));
    return keys.length ? read(keys, signal) : null;
  }

  async function loadWorkspace(signal = undefined) {
    return { ...emptyWorkspace(), ...await read([...collections, 'analytics'], signal) };
  }

  // This path can run again after a confirmed write. It performs reads only.
  async function reconcile(current, { resource, id, detailKey, addition }, signal = undefined) {
    if (resource === 'notifications') return { ...current, ...await read(['notifications'], signal) };
    const detailId = resource === 'items' && id && (detailKey || current.items.some(row => row.id === id && row.detailsLoaded));
    const previous = detailId && current.items.find(row => row.id === id);
    const next = detailKey ? { ...current, items: current.items.slice() } : await loadWorkspace(signal);
    if (detailId) {
      const details = await resources.itemDetails(id, signal);
      const index = next.items.findIndex(row => row.id === id);
      if (index !== -1) {
        for (const key of ['comments', 'subtasks']) {
          const rows = details[key];
          const extra = previous?.[key]?.slice(500) || [];
          if (addition && key === detailKey) {
            const index = extra.findIndex(row => row.id === addition.id);
            if (index >= 0) extra[index] = addition;
            else extra.push(addition);
          }
          if (!extra.length) continue;
          const ids = new Set(rows.map(row => row.id));
          for (const row of extra) if (!ids.has(row.id)) rows.push(row);
        }
        next.items[index] = { ...next.items[index], ...details, detailsLoaded: true };
      }
    }
    if (!detailKey) next.items = mergeItemDetails(next.items, current.items, id);
    return next;
  }

  async function commit(current, { resource, id, values, operation }) {
    let addition;
    if (operation === 'delete') {
      const name = { projects: 'deleteProject', items: 'deleteItem', members: 'deleteMember', pages: 'deletePage' }[resource];
      if (!name) throw Error('Deletion is not supported by the server.');
      await api.call(name, { params: { id } });
    } else if (!id) await resources.create(resource, values, current);
    else if (resource === 'notifications') await resources.readNotification(id);
    else if (resource === 'items') {
      const previous = current.items.find(row => row.id === id);
      if (values.comments) {
        const added = values.comments.slice(previous.comments.length);
        if (added.length !== 1) throw Error('Add one comment at a time.');
        addition = await resources.addComment(id, added[0].text);
      } else if (values.subtasks) {
        const added = values.subtasks.slice(previous.subtasks.length);
        if (added.length === 1) addition = await resources.addSubtask(id, added[0].title);
        else if (added.length > 1) throw Error('Add one subtask at a time.');
        else {
          const existing = new Map(previous.subtasks.map(row => [row.id, row.done]));
          const changed = values.subtasks.filter(row => existing.has(row.id) && row.done !== existing.get(row.id));
          if (changed.length !== 1 || !changed[0].id) throw Error('Reload subtasks before changing completion.');
          addition = await resources.toggleSubtask(changed[0].id, changed[0].done);
        }
      } else if (values.status && Object.keys(values).every(key => ['status', 'previous'].includes(key))) {
        await resources.moveItem(id, values.status);
      } else {
        const body = Object.fromEntries(Object.entries(values).filter(([key]) => ['title', 'description', 'type', 'status', 'priority', 'estimate', 'labels'].includes(key)));
        if (Object.hasOwn(values, 'due')) body.due_date = values.due || null;
        await api.call('updateItem', { params: { id }, body });
      }
    } else if (resource === 'pages') await resources.updatePage(id, values);
    else if (resource === 'members') await api.call('updateMember', { params: { id }, body: { role: values.role } });
    else if (resource === 'cycles') await api.call('updateCycle', { params: { id }, body: Object.fromEntries(Object.entries(values).filter(([key]) => ['name', 'status', 'goal'].includes(key))) });
    else throw Error('This update is not supported by the server.');
    const detailKey = values?.comments ? 'comments' : values?.subtasks ? 'subtasks' : null;
    const change = { resource, id: operation === 'delete' ? null : id, detailKey, addition };
    try {
      return await reconcile(current, change);
    } catch (error) {
      throw Object.assign(error, { mutationCommitted: true, change });
    }
  }
  return { remote: true, reconcile, loadWorkspace, refreshScreen, commit, itemDetails: resources.itemDetails, health: () => api.call('health') };
}
