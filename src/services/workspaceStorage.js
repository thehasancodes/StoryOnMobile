import { applyChange, planningLinks } from '../model.js';

const key = 'guildboard:demo:v1';
const backupKey = 'guildboard:demo:before-planning-v2';

export function migrateWorkspace(data) {
  const version = data.schemaVersion ?? 1;
  if (![1, 2].includes(version)) throw Error('Unsupported workspace version');
  if (version === 2) return data;
  return { ...data, schemaVersion: 2, items: data.items.map(item => ({
    ...Object.fromEntries(Object.keys(planningLinks).map(field => [field, ''])), ...item,
  })) };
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
        if (await storage.getItem(backupKey) === null) await storage.setItem(backupKey, raw);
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
