import { applyChange, planningLinks } from '../model.js';
import { datedResources, migratePlanningDates } from '../planningDates.js';

const key = 'guildboard:demo:v1';
const backupKey = 'guildboard:demo:before-planning-v2';
const datesBackupKey = 'guildboard:demo:before-dates-v3';
const currentVersion = 3;

function addPlanningLinks(data) {
  const defaults = Object.fromEntries(Object.keys(planningLinks).map(field => [field, '']));
  return { ...data, items: data.items.map(item => ({ ...defaults, ...item })) };
}

function addPlanningDates(data) {
  const records = Object.fromEntries(datedResources.map(resource =>
    [resource, data[resource].map(row => migratePlanningDates(resource, row))]));
  return { ...data, schemaVersion: currentVersion, ...records };
}

function validateWorkspace(data, seed) {
  if (!data?.settings?.name) throw Error('Invalid workspace');
  for (const [name, sample] of Object.entries(seed)) {
    if (!(name in data) || (Array.isArray(sample) && !Array.isArray(data[name]))) throw Error('Invalid workspace');
  }
}

async function backupOnce(storage, backup, raw) {
  if (await storage.getItem(backup) === null) await storage.setItem(backup, raw);
}

export function migrateWorkspace(data) {
  const version = data.schemaVersion ?? 1;
  if (![1, 2, 3].includes(version)) throw Error('Unsupported workspace version');
  if (version === currentVersion) return data;
  const linked = version === 1 ? addPlanningLinks(data) : data;
  return addPlanningDates(linked);
}

// Inject storage so migration and failed writes can be checked without a device.
export function createWorkspaceStorage(storage, createSeed) {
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
      validateWorkspace(data, seed);
      const next = migrateWorkspace(data);
      if (next !== data) {
        if ((data.schemaVersion ?? 1) < 2) await backupOnce(storage, backupKey, raw);
        await backupOnce(storage, datesBackupKey, raw);
        await storage.setItem(key, JSON.stringify(next));
      }
      return next;
    },
    async commit(data, change) {
      const next = applyChange(data, change);
      await storage.setItem(key, JSON.stringify(next));
      return next;
    },
  };
}
