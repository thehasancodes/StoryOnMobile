import test from 'node:test';
import assert from 'node:assert/strict';
import { createRemoteWorkspace, emptyWorkspace } from '../../src/services/api/remoteWorkspace.js';

const metrics = { created: 0, completed: 0, active: 0, points: 0, average_lead_days: 0, projects: [] };

test('remote workspace loads server collections without demo records', async () => {
  const service = createRemoteWorkspace({ async call(name) { return name === 'analytics' ? metrics : []; } });
  const data = await service.loadWorkspace();
  assert.deepEqual(data.items, []);
  assert.equal(data.analytics.created, 0);
  assert.equal(service.remote, true);
});

test('successful creation followed by failed refresh is marked committed and never retried', async () => {
  const calls = [];
  const service = createRemoteWorkspace({ async call(name) {
    calls.push(name);
    if (name === 'createProject') return { id: 'p' };
    throw Error('Offline');
  } });
  await assert.rejects(service.commit(emptyWorkspace(), { resource: 'projects', values: { name: 'Project', key: 'P' } }), { mutationCommitted: true });
  assert.equal(calls.filter(name => name === 'createProject').length, 1);
});

test('unsupported mutations fail before making a request', async () => {
  const service = createRemoteWorkspace({ async call() { assert.fail('Unexpected request'); } });
  await assert.rejects(service.commit(emptyWorkspace(), { resource: 'projects', id: 'p', values: {} }), /not supported/);
});

test('supported edits, deletes, collaboration and read actions reach dedicated endpoints', async () => {
  const calls = [];
  const service = createRemoteWorkspace({ async call(name, options) {
    calls.push({ name, options });
    if (name === 'analytics') return metrics;
    return name.startsWith('list') ? [] : {};
  } });
  const data = { ...emptyWorkspace(), items: [{ id: 'W-1', comments: [], subtasks: [{ id: 's', done: false }] }] };
  for (const [resource, id, values, operation, expected] of [
    ['items', 'W-1', { status: 'Done', previous: 'Todo' }, 'save', 'moveItem'],
    ['items', 'W-1', { title: 'Changed' }, 'save', 'updateItem'],
    ['items', 'W-1', { comments: [{ text: 'Hello' }] }, 'save', 'createComment'],
    ['items', 'W-1', { subtasks: [{ id: 's', done: true }] }, 'save', 'updateSubtask'],
    ['items', 'W-1', { subtasks: [{ id: 's', done: false }, { title: 'New' }] }, 'save', 'createSubtask'],
    ['members', 'm', { role: 'admin' }, 'save', 'updateMember'],
    ['cycles', 'c', { name: 'Sprint', status: 'Current' }, 'save', 'updateCycle'],
    ['pages', 'p', { title: 'Page', preview: 'Body' }, 'save', 'updatePage'],
    ['notifications', '*', { read: true }, 'save', 'readAllNotifications'],
    ['notifications', 'n', { read: true }, 'save', 'readNotification'],
    ['items', 'W-1', {}, 'delete', 'deleteItem'],
    ['projects', 'p', {}, 'delete', 'deleteProject'],
    ['members', 'm', {}, 'delete', 'deleteMember'],
    ['pages', 'p', {}, 'delete', 'deletePage'],
  ]) {
    calls.length = 0;
    await service.commit(data, { resource, id, values, operation });
    assert.equal(calls[0].name, expected);
    assert.ok(calls.some(call => call.name === 'listProjects'));
  }
});
