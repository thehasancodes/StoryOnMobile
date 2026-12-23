import test from 'node:test';
import assert from 'node:assert/strict';
import { demoWorkspace } from '../../src/services/preview/data.js';
import { applyChange, planningScope } from '../../src/services/preview/localChanges.js';
import { summarize, transition } from '../../src/workspace/model.js';
import { createWorkspaceStorage, migrateWorkspace } from '../legacy/workspaceStorage.js';

const key = 'guildboard:demo:v1';
const backupKey = 'guildboard:demo:before-planning-v2';
function fixture(data = demoWorkspace()) {
  const entries = new Map([[key, JSON.stringify(data)]]);
  const storage = {
    async getItem(name) { return entries.get(name) ?? null; },
    async setItem(name, value) { entries.set(name, value); },
  };
  return { entries, storage, service: createWorkspaceStorage(storage, demoWorkspace, applyChange) };
}

test('migration preserves existing records and backs up the original snapshot only once', async () => {
  const original = structuredClone(demoWorkspace());
  original.items[0].comments.push({ text: 'Keep this comment' });
  original.items[0].relations.push(original.items[1].id);
  original.projects[0] = { ...original.projects[0], archived: true };
  original.views.push({ id: 'saved', name: 'My view', rules: [] });
  const { entries, service } = fixture(original);
  const data = await service.loadWorkspace();
  assert.equal(data.schemaVersion, 4);
  assert.equal(entries.get(backupKey), JSON.stringify(original));
  for (const [name, value] of Object.entries(original)) {
    if (!['items', 'settings'].includes(name)) assert.deepEqual(data[name], value);
  }
  assert.deepEqual({ ...data.settings, historyStartedAt: undefined }, { ...original.settings, historyStartedAt: undefined });
  assert.ok(data.settings.historyStartedAt);
  original.items.forEach((item, index) => {
    assert.deepEqual(data.items[index], { cycleId: '', moduleId: '', ...item });
  });
  assert.equal(migrateWorkspace(data), data);
  assert.deepEqual(await service.loadWorkspace(), data);
  assert.equal(entries.get(backupKey), JSON.stringify(original));
});

test('board status changes persist once and update only linked planning scopes', async () => {
  const { service } = fixture();
  let data = await service.loadWorkspace();
  const item = data.items[0];
  data = await service.commit(data, { resource: 'items', id: item.id,
    values: { cycleId: '1', moduleId: '2' } });
  const before = data;
  data = await service.commit(data, { resource: 'items', id: item.id, values: transition(item, 'Done') });
  assert.equal(data.audit.length, before.audit.length + 1);
  assert.equal(summarize(data).completed, summarize(before).completed + 1);
  for (const [resource, id] of [['cycles', '1'], ['modules', '2']]) {
    assert.equal(planningScope(data, resource, id).progress, 100);
    assert.equal(planningScope(data, resource, id).total, 1);
    assert.equal(planningScope(data, resource, 'other').total, 0);
  }
  assert.deepEqual(await service.loadWorkspace(), JSON.parse(JSON.stringify(data)));
  data = await service.commit(data, { resource: 'items', id: item.id,
    values: transition(data.items[0], data.items[0].previous) });
  assert.equal(planningScope(data, 'cycles', '1').progress, 0);
  assert.equal(data.items[0].status, item.status);
  data = await service.commit(data, { resource: 'items', id: item.id, values: { cycleId: '2', moduleId: '' } });
  assert.equal(planningScope(data, 'cycles', '1').total, 0);
  assert.equal(planningScope(data, 'cycles', '2').total, 1);
  assert.equal(planningScope(data, 'modules', '2').total, 0);
  assert.equal(planningScope(data, 'releases', '3').total, 0);
});

test('invalid links cannot overwrite saved items and linked IDs survive renaming', async () => {
  const { service, entries } = fixture();
  let data = await service.loadWorkspace();
  const saved = entries.get(key);
  await assert.rejects(service.commit(data, { resource: 'items', id: data.items[0].id, values: { cycleId: 'missing' } }));
  assert.equal(entries.get(key), saved);
  data = applyChange(data, { resource: 'items', id: data.items[0].id, values: { cycleId: '1' } });
  data = applyChange(data, { resource: 'cycles', id: '1', values: { name: 'Renamed' } });
  assert.equal(planningScope(data, 'cycles', '1').total, 1);
  data = applyChange(data, { resource: 'cycles', values: { name: 'New' } }, 50);
  data = applyChange(data, { resource: 'cycles', values: { name: 'Another' } }, 50);
  assert.equal(new Set(data.cycles.map(row => row.id)).size, data.cycles.length);
});

test('scope progress counts linked items rather than points or unrelated completions', () => {
  let data = migrateWorkspace(demoWorkspace());
  for (const item of data.items.slice(0, 3)) {
    data = applyChange(data, { resource: 'items', id: item.id, values: { cycleId: '1' } });
  }
  assert.equal(planningScope(data, 'cycles', '1').total, 3);
  assert.equal(planningScope(data, 'cycles', '1').completed, 1);
  assert.equal(planningScope(data, 'cycles', '1').progress, 33);
  data = applyChange(data, { resource: 'items', id: data.items[2].id, values: { cycleId: '' } });
  assert.equal(planningScope(data, 'cycles', '1').progress, 0);
  assert.equal(planningScope(data, 'cycles', '1').total, 2);
});

test('failed backups or writes leave the original snapshot and input state intact', async () => {
  for (const failedKey of [backupKey, key]) {
    const { service, storage, entries } = fixture();
    const original = entries.get(key);
    const write = storage.setItem;
    storage.setItem = async (name, value) => {
      if (name === failedKey) throw Error('Storage full');
      return write(name, value);
    };
    await assert.rejects(service.loadWorkspace(), /Storage full/);
    assert.equal(entries.get(key), original);
    storage.setItem = write;
    const data = await service.loadWorkspace();
    const saved = entries.get(key);
    storage.setItem = async () => { throw Error('Storage full'); };
    await assert.rejects(service.commit(data, { resource: 'items', id: data.items[0].id, values: { status: 'Done' } }));
    assert.equal(data.items[0].status, 'In Progress');
    assert.equal(entries.get(key), saved);
  }
});

test('fresh workspaces migrate and unsupported versions are not overwritten', async () => {
  const { service, entries } = fixture();
  entries.delete(key);
  const data = await service.loadWorkspace();
  assert.equal(data.schemaVersion, 4);
  assert.ok(data.items.every(item => item.cycleId === ''));
  assert.equal(entries.has(backupKey), false);
  const future = JSON.stringify({ ...data, schemaVersion: 99 });
  entries.set(key, future);
  await assert.rejects(service.loadWorkspace(), /Unsupported/);
  assert.equal(entries.get(key), future);
});
