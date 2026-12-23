import test from 'node:test';
import assert from 'node:assert/strict';
import { legacyWorkspace } from '../fixtures/workspace.js';
import { createWorkspaceStorage, migrateWorkspace } from './workspaceStorage.js';
import { validateWorkspace } from './workspaceSchema.js';

test('malformed current snapshots are rejected without overwriting saved data', async () => {
  for (const field of ['transfers', 'itemEvents', 'timer', 'items']) {
    for (const value of [undefined, 'invalid']) {
      const data = { ...migrateWorkspace(legacyWorkspace()), [field]: value };
      const raw = JSON.stringify(data);
      let writes = 0;
      const storage = { async getItem() { return raw; }, async setItem() { writes++; } };
      const service = createWorkspaceStorage(storage, legacyWorkspace);
      await assert.rejects(service.loadWorkspace(), /Invalid workspace/);
      assert.equal(writes, 0, field);
    }
  }
});

test('shared schema accepts legacy migration and requires canonical remote revisions', async () => {
  const legacy = legacyWorkspace();
  assert.equal(validateWorkspace(legacy), legacy);
  const data = migrateWorkspace(legacy);
  for (const revision of [undefined, null, '1', -1, 1.5]) {
    assert.throws(() => validateWorkspace({ ...data, revision }, { remote: true }), /Invalid workspace/);
  }
  assert.doesNotThrow(() => validateWorkspace({ ...data, revision: 0 }, { remote: true }));
  assert.throws(() => migrateWorkspace({ ...legacy, itemEvents: {} }), /Invalid workspace/);
});

test('v2 migration backs up the exact snapshot, retains links and retries failed writes safely', async () => {
  const original = { ...legacyWorkspace(), schemaVersion: 2 };
  original.cycles = [{ id: 'old', dates: 'Dec 30 – Jan 10', name: 'Old cycle' }];
  original.items[0].cycleId = 'old';
  const key = 'guildboard:demo:v1';
  const backup = 'guildboard:demo:before-dates-v3';
  const raw = JSON.stringify(original);
  const entries = new Map([[key, raw]]);
  let fail = true;
  const service = createWorkspaceStorage({
    async getItem(name) { return entries.get(name) ?? null; },
    async setItem(name, value) { if (fail && name === key) throw Error('Full'); entries.set(name, value); },
  }, legacyWorkspace);
  await assert.rejects(service.loadWorkspace(), /Full/);
  assert.equal(entries.get(key), raw);
  assert.equal(entries.get(backup), raw);
  fail = false;
  const migrated = await service.loadWorkspace();
  assert.equal(migrated.schemaVersion, 4);
  assert.equal(migrated.items[0].cycleId, 'old');
  assert.equal(migrated.cycles[0].dates, original.cycles[0].dates);
  assert.equal(migrated.cycles[0].startDate, '');
  assert.equal(migrateWorkspace(migrated), migrated);
  assert.deepEqual(await service.loadWorkspace(), migrated);
  assert.equal(entries.get(backup), raw);
});
