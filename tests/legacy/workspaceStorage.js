import { planningLinks } from '../../src/workspace/model.js';
import { migratePlanningDates } from './planning.js';
import { datedResources } from '../../src/utils/planningDates.js';
import { validateWorkspace, workspaceVersion } from './workspaceSchema.js';

const key = 'guildboard:demo:v1';
const backupKey = 'guildboard:demo:before-planning-v2';
const datesBackupKey = 'guildboard:demo:before-dates-v3';
const currentVersion = workspaceVersion;
const parityBackupKey = 'guildboard:demo:before-parity-v4';

function addPlanningLinks(data) {
  const defaults = Object.fromEntries(Object.keys(planningLinks).map(field => [field, '']));
  return { ...data, items: data.items.map(item => ({ ...defaults, ...item })) };
}

function addPlanningDates(data) {
  const records = Object.fromEntries(datedResources.map(resource =>
    [resource, data[resource].map(row => migratePlanningDates(resource, row))]));
  return { ...data, schemaVersion: 3, ...records };
}

async function backupOnce(storage, backup, raw) {
  if (await storage.getItem(backup) === null) await storage.setItem(backup, raw);
}

export function migrateWorkspace(data) {
  validateWorkspace(data);
  const version = data.schemaVersion ?? 1;
  if (![1, 2, 3, 4].includes(version)) throw Error('Unsupported workspace version');
  if (version === currentVersion) return data;
  const linked = version === 1 ? addPlanningLinks(data) : data;
  const dated = version < 3 ? addPlanningDates(linked) : linked;
  return { ...dated, schemaVersion: currentVersion, itemEvents: dated.itemEvents || [], transfers: dated.transfers || [],
    settings: { ...dated.settings, historyStartedAt: dated.settings.historyStartedAt || new Date().toISOString() } };
}

// Storage migrations run independently. Only the preview write tests supply a mutation handler.
export function createWorkspaceStorage(storage, createSeed, applyChange) {
  return {
    async loadWorkspace() {
      const raw = await storage.getItem(key);
      const seed = createSeed();
      if (raw === null) {
        const data = migrateWorkspace(seed);
        await storage.setItem(key, JSON.stringify(data));
        return data;
      }
      const data = JSON.parse(raw);
      const next = migrateWorkspace(data);
      if (next !== data) {
        if ((data.schemaVersion ?? 1) < 2) await backupOnce(storage, backupKey, raw);
        if ((data.schemaVersion ?? 1) < 3) await backupOnce(storage, datesBackupKey, raw);
        await backupOnce(storage, parityBackupKey, raw);
        await storage.setItem(key, JSON.stringify(next));
      }
      return next;
    },
    async commit(data, change) {
      if (!applyChange) throw Error('This migration fixture is read-only');
      const next = applyChange(data, change);
      await storage.setItem(key, JSON.stringify(next));
      return next;
    },
  };
}
