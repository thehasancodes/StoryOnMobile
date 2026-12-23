import { demoWorkspace } from './data.js';
import { applyChange, planningScope } from './localChanges.js';
import { summarize } from '../../workspace/model.js';

const user = { id: 'preview', display_name: 'Guildmaster', email: 'preview@example.invalid' };

function previewData(data) {
  const { campaigns, completed, remaining } = summarize({ ...data, analytics: undefined });
  const analytics = {
    created: data.items.length, completed, active: remaining,
    points: data.items.reduce((sum, item) => sum + (item.estimate || 0), 0),
    average_lead_days: 0,
    projects: campaigns.map(p => ({ id: p.id, name: p.name, created: p.quests, completed: p.done, progress: p.progress })),
  };
  const members = data.members.map(member => ({
    ...member, active_quests: data.items.filter(t => t.assignee === member.name && t.status !== 'Done').length,
  }));
  const cycles = data.cycles.map(cycle => {
    const { progress, total, completed } = planningScope(data, 'cycles', cycle.id);
    return { ...cycle, progress, total, completed };
  });
  return { ...data, members, cycles, analytics };
}

// Session-only sample data. Neither credentials nor device storage are needed.
export function createPreviewWorkspace() {
  const seed = demoWorkspace();
  seed.members.unshift({ id: user.id, name: user.display_name, email: user.email, status: 'active', role: 'owner', avatar: '✦', tone: 'mint', online: true });
  seed.items = seed.items.map(item => item.project === 'web' ? { ...item, cycleId: '1' } : item);
  let data = previewData(seed);
  let signedIn = true;
  const accountService = {
    async getCurrentUser() {
      if (!signedIn) throw Object.assign(Error('Preview closed'), { status: 401 });
      return user;
    },
    async getProviders() { return { google: false }; },
    async authenticate() { signedIn = true; return user; },
    async signOut() { signedIn = false; },
  };
  const service = {
    remote: false,
    preview: {
      banner: 'LOCAL PREVIEW · Changes reset on reload',
      accountNotice: 'Local preview · Sample changes reset on a full reload.',
      openLabel: 'Open preview',
      memberHint: 'Add a sample member to this preview.',
      emailHint: 'Use a sample email. No invitation will be sent.',
      saveError: 'Could not update this preview. Reload to reset the sample data.',
    },
    async loadWorkspace() { return data; },
    async commit(current, change) {
      const { resource, id, operation } = change;
      const values = { ...change.values };
      if (!id && resource === 'members') {
        Object.assign(values, { name: values.email.split('@')[0], status: 'active', avatar: '✦', tone: 'mint', online: true });
      }
      if (resource !== 'items' && values.project) {
        values.project = current.projects.find(p => p.id === values.project)?.name ?? values.project;
      }
      for (const key of ['assignee', 'lead', 'owner']) {
        if (values[key]) values[key] = current.members.find(m => m.id === values[key])?.name ?? values[key];
      }
      if (values.comments) {
        values.comments = values.comments.map(c => c.author ? c : { ...c, author: user.display_name, at: new Date().toLocaleString() });
      }
      let next = applyChange(current, { ...change, values });
      if (operation === 'delete' && resource === 'projects') {
        const project = current.projects.find(p => p.id === id);
        next.items = next.items.filter(item => item.project !== id);
        for (const key of ['cycles', 'modules', 'milestones']) {
          next[key] = next[key].filter(row => row.project !== project.name);
        }
      }
      data = previewData(next);
      return data;
    },
  };
  return { service, accountService };
}
