import { createResourceService } from './resourceContracts.js';

const collections = ['projects', 'items', 'members', 'cycles', 'modules', 'pages', 'milestones', 'initiatives', 'notifications'];
export const emptyWorkspace = () => ({ projects: [], items: [], members: [], cycles: [], modules: [], pages: [], milestones: [], initiatives: [], notifications: [], settings: { name: 'StoryOn' } });

export function createRemoteWorkspace(api) {
  const resources = createResourceService(api);
  async function loadWorkspace() {
    const [rows, analytics] = await Promise.all([
      Promise.all(collections.map(key => resources.list(key))), resources.analytics(),
    ]);
    return { ...emptyWorkspace(), ...Object.fromEntries(collections.map((key, i) => [key, rows[i]])), analytics };
  }
  async function commit(current, { resource, id, values, operation }) {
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
        await resources.addComment(id, added[0].text);
      } else if (values.subtasks) {
        const added = values.subtasks.slice(previous.subtasks.length);
        if (added.length === 1) await resources.addSubtask(id, added[0].title);
        else if (added.length > 1) throw Error('Add one subtask at a time.');
        else {
          const existing = new Map(previous.subtasks.map(row => [row.id, row.done]));
          const changed = values.subtasks.filter(row => existing.has(row.id) && row.done !== existing.get(row.id));
          if (changed.length !== 1 || !changed[0].id) throw Error('Reload subtasks before changing completion.');
          await resources.toggleSubtask(changed[0].id, changed[0].done);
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
    // A failed read after a successful mutation must never encourage replaying a create.
    try {
      const next = await loadWorkspace();
      // A list response omits discussions. Preserve details for other open item screens.
      const cached = new Map(current.items.map(item => [item.id, item]));
      const changedId = resource === 'items' && operation !== 'delete' ? id : null;
      const details = changedId && (cached.get(changedId)?.detailsLoaded || values.comments || values.subtasks)
        ? await resources.itemDetails(changedId) : null;
      next.items = next.items.map(row => {
        const previous = cached.get(row.id);
        if (details && row.id === changedId) return { ...row, ...details, detailsLoaded: true };
        if (!previous?.detailsLoaded) return row;
        const { comments, subtasks } = previous;
        return { ...row, comments, subtasks, detailsLoaded: true };
      });
      return next;
    } catch (error) {
      throw Object.assign(error, { mutationCommitted: true });
    }
  }
  return { remote: true, loadWorkspace, commit, itemDetails: resources.itemDetails, health: () => api.call('health') };
}
