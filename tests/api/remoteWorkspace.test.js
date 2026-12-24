import test from 'node:test';
import assert from 'node:assert/strict';
import { createRemoteWorkspace, emptyWorkspace } from '../../src/services/api/remoteWorkspace.js';

const metrics = { created: 0, completed: 0, active: 0, points: 0, average_lead_days: 0, projects: [] };

test('focus skips fresh data and only reloads stale resources on the visible screen', async t => {
  let now = 1000;
  t.mock.method(Date, 'now', () => now);
  const calls = [];
  const service = createRemoteWorkspace({ async call(name) {
    calls.push(name);
    return name === 'analytics' ? metrics : [];
  } });
  await service.loadWorkspace();
  calls.length = 0;
  now += 299999;
  assert.equal(await service.refreshScreen('Home', true), null);
  assert.deepEqual(calls, []);
  assert.deepEqual(await service.refreshScreen('Notifications'), { notifications: [] });
  now++;
  await service.refreshScreen('Board', true);
  assert.equal(await service.refreshScreen('Calendar', true), null);
  assert.equal(await service.refreshScreen('Notifications', true), null);
  assert.deepEqual(calls, ['listNotifications', 'listItems']);
});

test('failed automatic refresh is throttled and manual retry bypasses it', async () => {
  let count = 0;
  const service = createRemoteWorkspace({ async call() {
    if (++count === 1) throw Error('Offline');
    return [];
  } });
  await assert.rejects(service.refreshScreen('Team', true), /Offline/);
  assert.equal(await service.refreshScreen('Team', true), null);
  assert.deepEqual(await service.refreshScreen('Team'), { members: [] });
  assert.equal(count, 2);
});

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
    if (name === 'createProject') return { id: 'p', name: 'Project' };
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
    if (name === 'createComment') return { id: 'c', body: 'Hello' };
    if (name === 'updateSubtask') return { id: 's', title: 'Task', completed: true };
    if (name === 'createSubtask') return { id: 's2', title: 'New', completed: false };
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
    if (values.comments || values.subtasks) {
      assert.deepEqual(calls.map(call => call.name), [expected, 'listComments', 'listSubtasks']);
    } else {
      assert.ok(calls.some(call => call.name === (resource === 'notifications' ? 'listNotifications' : 'listProjects')));
    }
  }
});

test('confirmed additions outside capped lists remain visible by ID', async () => {
  const item = { id: 'i', title: 'Task', project: 'p', priority: 'Low', labels: [], status: 'Todo', comments: [], subtasks: [] };
  const service = createRemoteWorkspace({ async call(name) {
    if (name === 'analytics') return metrics;
    if (name === 'listItems') return [item];
    if (name === 'createComment') return { id: 'new', body: 'Hello' };
    if (name === 'createSubtask') return { id: 'new', title: 'Task', completed: false };
    if (name === 'listComments' || name === 'listSubtasks') return Array.from({ length: 500 },
      (_, i) => ({ id: String(i), title: 'Task', completed: false, body: 'Hello' }));
    return [];
  } });
  for (const key of ['comments', 'subtasks']) {
    const result = await service.commit({ ...emptyWorkspace(), items: [item] }, {
      resource: 'items', id: item.id, values: { [key]: [{ title: 'Task', text: 'Hello' }] },
    });
    assert.equal(result.items[0][key].length, 501);
    assert.equal(result.items[0][key].at(-1).id, 'new');
  }
});

test('notification read reconciles only notifications and preserves every unrelated reference', async () => {
  for (const id of ['n', '*']) {
    const calls = [];
    const current = emptyWorkspace();
    const service = createRemoteWorkspace({ async call(name) {
      calls.push(name);
      if (name === 'listNotifications') return [{ id: 'n', read: true, body: 'Done', title: 'Task' }];
      return name === 'analytics' ? metrics : [];
    } });
    const next = await service.commit(current, { resource: 'notifications', id, values: { read: true } });
    assert.deepEqual(calls, [id === '*' ? 'readAllNotifications' : 'readNotification', 'listNotifications']);
    assert.equal(next.notifications[0].read, true);
    for (const key of Object.keys(current)) if (key !== 'notifications') assert.equal(next[key], current[key]);
  }
});

test('failure after notification write preserves the snapshot and never repeats the write', async () => {
  for (const status of [503, 401, 403]) {
    const calls = [];
    const current = { ...emptyWorkspace(), notifications: [{ id: 'n', read: false }] };
    const service = createRemoteWorkspace({ async call(name) {
      calls.push(name);
      if (name === 'listNotifications') throw Object.assign(Error('read failed'), { status });
      return name === 'analytics' ? metrics : [];
    } });
    await assert.rejects(service.commit(current, { resource: 'notifications', id: 'n', values: {} }), { mutationCommitted: true, status });
    assert.deepEqual(calls, ['readNotification', 'listNotifications']);
    assert.equal(current.notifications[0].read, false);
  }
});

test('only successful reads become fresh, aggregates expire after an item-only refresh', async t => {
  let now = 1000;
  t.mock.method(Date, 'now', () => now);
  const calls = [];
  let fail = false;
  const service = createRemoteWorkspace({ async call(name) {
    calls.push(name);
    if (fail) throw Error('offline');
    return name === 'analytics' ? metrics : [];
  } });
  await service.loadWorkspace();
  await service.refreshScreen('Board');
  calls.length = 0;
  await service.refreshScreen('Home', true);
  assert.deepEqual(calls, ['listProjects', 'listMembers', 'listCycles', 'analytics']);
  fail = true;
  await assert.rejects(service.refreshScreen('Team'), /offline/);
  fail = false;
  now += 30000;
  assert.deepEqual(await service.refreshScreen('Team', true), { members: [] });
  assert.equal(await service.refreshScreen('Team', true), null);
});

test('cancelled reads cannot mark stale rows fresh and permission errors win over offline failures', async () => {
  const controller = new AbortController();
  const service = createRemoteWorkspace({ async call(name, { signal }) {
    if (signal) controller.abort();
    else if (name === 'listItems') throw Error('offline');
    else if (name === 'listProjects') throw Object.assign(Error('denied'), { status: 403 });
    return [];
  } });
  await assert.rejects(service.refreshScreen('Team', true, controller.signal), /cancelled/);
  assert.deepEqual(await service.refreshScreen('Team', true), { members: [] });
  await assert.rejects(service.refreshScreen('Home'), { status: 403 });
});

test('recovery after a confirmed write is read-only and uses the latest workspace', async () => {
  const calls = [];
  const service = createRemoteWorkspace({ async call(name) {
    calls.push(name);
    if (calls.length === 2) throw Error('offline');
    return [];
  } });
  const current = emptyWorkspace();
  const failure = await service.commit(current, { resource: 'notifications', id: '*' }).catch(error => error);
  assert.equal(failure.mutationCommitted, true);
  const currentItems = [{ id: 'other' }];
  const latest = await service.reconcile({ ...current, items: currentItems }, failure.change);
  assert.equal(latest.items, currentItems);
  assert.deepEqual(calls, ['readAllNotifications', 'listNotifications', 'listNotifications']);
});

test('comment reconciliation costs three calls and status refreshes all authoritative totals', async () => {
  const item = { id: 'a', title: 'Task', project: 'p', status: 'Todo', priority: 'Low', labels: [], comments: [], subtasks: [] };
  const current = { ...emptyWorkspace(), items: [item] };
  const calls = [];
  const service = createRemoteWorkspace({ async call(name) {
    calls.push(name);
    if (name === 'createComment') return { id: 'c', body: 'new' };
    if (name === 'analytics') return metrics;
    return name === 'listItems' ? [item] : [];
  } });
  await service.commit(current, { resource: 'items', id: 'a', values: { comments: [{ text: 'new' }] } });
  assert.deepEqual(calls, ['createComment', 'listComments', 'listSubtasks']);
  calls.length = 0;
  await service.commit(current, { resource: 'items', id: 'a', values: { status: 'Done' } });
  assert.equal(calls.length, 11);
  assert.equal(calls[0], 'moveItem');
  assert.ok(['analytics', 'listMembers', 'listCycles', 'listProjects', 'listItems'].every(name => calls.includes(name)));
});
