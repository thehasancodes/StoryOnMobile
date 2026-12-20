import { applyChange, planningLinks } from '../model.js';
import { datedResources, migratePlanningDates } from '../planningDates.js';

const key = 'guildboard:demo:v1';
const backupKey = 'guildboard:demo:before-planning-v2';
const datesBackupKey = 'guildboard:demo:before-dates-v3';

export function migrateWorkspace(data) {
  const version = data.schemaVersion ?? 1;
  if (![1, 2, 3].includes(version)) throw Error('Unsupported workspace version');
  if (version === 3) return data;
  const linked = version === 1 ? { ...data, items: data.items.map(item => ({
    ...Object.fromEntries(Object.keys(planningLinks).map(field => [field, ''])), ...item,
  })) } : data;
  return { ...linked, schemaVersion: 3, ...Object.fromEntries(datedResources.map(resource =>
    [resource, linked[resource].map(row => migratePlanningDates(resource, row))])) };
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
      if (!data?.settings?.name) throw Error('Invalid workspace');
      for (const [name, sample] of Object.entries(seed)) {
        if (!(name in data) || (Array.isArray(sample) && !Array.isArray(data[name]))) throw Error('Invalid workspace');
      }
      const next = migrateWorkspace(data);
      if (next !== data) {
        if ((data.schemaVersion ?? 1) < 2 && await storage.getItem(backupKey) === null) await storage.setItem(backupKey, raw);
        if (await storage.getItem(datesBackupKey) === null) await storage.setItem(datesBackupKey, raw);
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
