import test from 'node:test';
import assert from 'node:assert/strict';
import { withoutClosedDetails, loadDetails, commitLatest, configureWorkspace, restoreSession, workspaceErrorMessage } from '../../src/workspace/session.js';
import { accountErrorMessage, canManageWorkspace } from '../../src/services/api/account.js';
import { createResourceService, createPayload, fromApi } from '../../src/services/api/resourceContracts.js';
import { createRemoteWorkspace, emptyWorkspace } from '../../src/services/api/remoteWorkspace.js';
import { editedValues, editorOptions, initialEditorValues, prepareEditorValues, editableFields } from '../../src/utils/editor.js';
import { summarize, transition } from '../../src/workspace/model.js';

const user = { id: 'me', display_name: 'Ada', email: 'ada@example.invalid' };
const metrics = { created: 0, completed: 0, active: 0, points: 0, average_lead_days: 0, projects: [] };

test('missing or invalid configuration never enables a device workspace', () => {
  for (const origin of [undefined, '', 'invalid', 'https://u:p@example.invalid', 'https://example.invalid/api/v1']) {
    assert.equal(configureWorkspace(origin), null);
  }
  assert.equal(configureWorkspace('https://example.invalid', true).service.remote, true);
});

test('registration ignores the session cookie and only login restores the new workspace', async t => {
  const { accountService } = configureWorkspace('https://example.invalid', true);
  const form = { email: user.email, password: 'sample-only-password' };
  const service = { loadWorkspace: t.mock.fn(async () => emptyWorkspace()) };
  let hasSession = false;
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const path = new URL(url).pathname;
    requests.push([options.method, path, options.credentials]);
    if (path === '/api/v1/auth/me') {
      return hasSession ? Response.json(user) : Response.json({}, { status: 401 });
    }
    const signup = path === '/api/v1/auth/register';
    assert.deepEqual(JSON.parse(options.body), signup ? { ...form, display_name: user.display_name } : form);
    // Both endpoints issue cookies. The client must opt out during registration.
    hasSession = options.credentials === 'include';
    return Response.json(user, { status: signup ? 201 : 200 });
  });
  await accountService.authenticate(true, { ...form, display_name: user.display_name });
  assert.deepEqual(requests, [['POST', '/api/v1/auth/register', 'omit']]);
  assert.equal(await restoreSession(accountService, service), null);
  assert.equal(service.loadWorkspace.mock.callCount(), 0);
  const login = await accountService.authenticate(false, form);
  const session = await restoreSession(accountService, service, login.id);
  assert.deepEqual(session.user, user);
  assert.equal(service.loadWorkspace.mock.callCount(), 1);
  assert.deepEqual(requests.slice(1), [
    ['GET', '/api/v1/auth/me', 'include'],
    ['POST', '/api/v1/auth/login', 'include'],
    ['GET', '/api/v1/auth/me', 'include'],
  ]);
});

test('a session is required before loading any data, including after expiry during a list request', async () => {
  const unauthorized = async () => { throw Object.assign(Error('Expired'), { status: 401 }); };
  const fail = { loadWorkspace: () => assert.fail('Should not load') };
  assert.equal(await restoreSession({ getCurrentUser: unauthorized }, fail), null);
  await assert.rejects(restoreSession({ getCurrentUser: async () => ({}) }, fail), /Invalid account/);
  const account = { getCurrentUser: async () => user };
  assert.equal(await restoreSession(account, fail, 'other-account'), null);
  assert.equal(await restoreSession(account, { loadWorkspace: unauthorized }), null);
  await assert.rejects(restoreSession(account, { loadWorkspace: async () => { throw Error('offline'); } }), /offline/);
  assert.match(accountErrorMessage({ status: 401 }), /incorrect/);
  assert.doesNotMatch(accountErrorMessage({ message: 'private information' }), /private information/);
});

test('only active owners and admins in the membership list can manage a workspace', () => {
  for (const role of ['admin', 'owner', 'member', 'viewer', null]) {
    const member = { id: user.id, role, status: 'active' };
    assert.equal(canManageWorkspace(user, [member]), ['admin', 'owner'].includes(role));
    assert.equal(canManageWorkspace(user, [{ ...member, status: 'disabled' }]), false);
    assert.equal(canManageWorkspace(user, [{ ...member, id: 'another' }]), false);
    assert.equal(canManageWorkspace(null, [member]), false);
  }
});

test('configured client restores server records and refreshes after a confirmed cascading delete', async t => {
  const project = { id: 'p', name: 'Guild', key: 'G', progress: 25, members: 2 };
  const item = { id: 'G-1', title: 'Test', project: 'p', type: 'Bug', priority: 'High', status: 'Done', labels: [] };
  let removed = false;
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(init.credentials, 'include');
    assert.ok(url.startsWith('https://example.invalid/api/v1/'));
    const path = new URL(url).pathname.slice(7);
    calls.push(init.method + ' ' + path);
    if (path === '/health') return Response.json({ status: 'healthy', database: 'connected' });
    if (path === '/auth/me') return Response.json(user);
    if (path === '/projects/p') {
      assert.equal(init.method, 'DELETE');
      assert.equal(init.body, undefined);
      removed = true;
      return new Response(null, { status: 204 });
    }
    if (path === '/analytics') return Response.json(removed ? metrics : {
      ...metrics, created: 4, completed: 1, active: 3,
      projects: [{ ...project, completed: 1, created: 4 }],
    });
    if (!removed && path === '/projects') return Response.json([project]);
    if (!removed && path === '/work-items') return Response.json([item]);
    return Response.json([]);
  });
  const { service, accountService } = configureWorkspace('https://example.invalid/', true);
  const session = await restoreSession(accountService, service);
  assert.equal(calls[0], 'GET /auth/me');
  assert.equal((await service.health()).database, 'connected');
  const summary = summarize(session.data);
  assert.equal(summary.remaining, 3);
  assert.equal(summary.campaigns[0].progress, 25);
  assert.equal(summary.campaigns[0].quests, 4);
  const next = await service.commit(session.data, { resource: 'projects', id: 'p', operation: 'delete', values: {} });
  assert.deepEqual(next.projects, []);
  assert.deepEqual(next.items, []);
  assert.equal(calls.filter(call => call.startsWith('DELETE')).length, 1);
});

test('changing a project limits the available cycles and modules to its own planning records', () => {
  const data = { ...emptyWorkspace(), projects: [{ id: 'a', name: 'App' }, { id: 'b', name: 'Web' }],
    cycles: [{ id: 'c', name: 'Sprint', project: 'App' }], modules: [{ id: 'm', name: 'Design', project: 'Web' }] };
  const choices = editorOptions('items', data, data.projects, 'a');
  assert.deepEqual(choices.cycleId, [['', 'Unassigned'], ['c', 'Sprint']]);
  assert.deepEqual(choices.moduleId, [['', 'Unassigned']]);
});

test('an open discussion survives unrelated writes and reloads after a comment', async () => {
  const item = { id: 'G-1', priority: 'Medium', labels: [], detailsLoaded: true, comments: [{ text: 'First' }], subtasks: [] };
  const service = createRemoteWorkspace({ async call(name) {
    if (name === 'analytics') return metrics;
    if (name === 'listItems') return [{ id: 'G-1', project: 'p', title: 'Test', status: 'Todo', priority: 'Medium', labels: [] }];
    if (name === 'createComment') return { id: '2', body: 'Second' };
    if (name === 'listComments') return [{ id: '1', body: 'First' }, { id: '2', body: 'Second' }];
    return [];
  } });
  const fresh = await service.commit({ ...emptyWorkspace(), items: [item] }, { resource: 'notifications', id: '*', values: { read: true } });
  assert.deepEqual(fresh.items[0].comments, item.comments);
  const updated = await service.commit(fresh, { resource: 'items', id: item.id, values: { comments: [...item.comments, { text: 'Second' }] } });
  assert.equal(updated.items[0].comments[1].id, '2');
});

test('malformed data and forbidden deletes fail without fallback or automatic replay', async () => {
  const calls = [];
  const service = createRemoteWorkspace({ async call(name) {
    calls.push(name);
    if (name === 'deleteProject') throw Object.assign(Error('Denied'), { status: 403 });
    if (name === 'analytics') return {};
    return [];
  } });
  await assert.rejects(service.commit(emptyWorkspace(), { resource: 'projects', id: 'p', operation: 'delete' }), { status: 403 });
  assert.deepEqual(calls, ['deleteProject']);
  await assert.rejects(service.loadWorkspace(), /Invalid analytics/);
  assert.throws(() => fromApi('items', { id: 'G-1' }), /Invalid work item/);
});

test('member and project selections use unique IDs even with duplicate names', () => {
  const data = { ...emptyWorkspace(),
    projects: [{ id: 'p1', name: 'App' }, { id: 'p2', name: 'App' }],
    members: [{ id: 'm1', name: 'Ada', email: 'a@example.invalid' }, { id: 'm2', name: 'Ada', email: 'b@example.invalid' }],
  };
  const options = editorOptions('modules', data, data.projects);
  assert.equal(options.lead[2][0], 'm2');
  assert.match(options.lead[2][1], /b@example/);
  const payload = createPayload('modules', { name: 'API', project: options.project[1][0], lead: 'm2' }, data);
  assert.equal(payload.project_id, 'p2');
  assert.equal(payload.lead_id, 'm2');
  assert.throws(() => createPayload('modules', { project: 'p1', lead: 'Ada' }, data), /unique/);
});

test('optional integer estimates, unrestricted page categories and absent cycle goals match server behavior', () => {
  const data = { ...emptyWorkspace(), projects: [{ id: 'p', name: 'App' }] };
  const defaults = initialEditorValues('items', null, {}, data.projects);
  const prepare = estimate => prepareEditorValues('items', { ...defaults, title: 'Test', estimate }, null, data);
  assert.equal(prepare('').values.estimate, null);
  assert.equal(prepare('0').values.estimate, 0);
  for (const invalid of ['1.4', '2147483648', '-1']) assert.match(prepare(invalid).error, /Points/);
  assert.equal(editorOptions('pages', data, data.projects).category, undefined);
  const cycle = { name: 'Sprint', status: 'Current' };
  const result = prepareEditorValues('cycles', cycle, cycle, data, editableFields('cycles'));
  assert.ok(!Object.hasOwn(result.values, 'goal'));
});

test('quest completion and reopening use confirmed totals and a failed save leaves the quest open', async t => {
  const { service } = configureWorkspace('https://example.invalid', true);
  const item = { id: 'WEB-1', title: 'Test', project: 'p', priority: 'High', labels: [], status: 'In Progress' };
  const writes = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const path = new URL(url).pathname;
    if (init.method === 'PATCH') {
      assert.equal(path, '/api/v1/work-items/WEB-1/status');
      const { status } = JSON.parse(init.body);
      writes.push(status);
      if (writes.length === 3) throw Error('Offline');
      item.status = status;
      return new Response(null, { status: 204 });
    }
    if (path === '/api/v1/work-items') return Response.json([item]);
    if (path === '/api/v1/analytics') {
      const completed = Number(item.status === 'Done');
      return Response.json({ ...metrics, created: 1, completed, active: 1 - completed });
    }
    return Response.json([]);
  });
  const ref = { current: await service.loadWorkspace() };
  const move = status => commitLatest(ref, service.commit, {
    resource: 'items', id: item.id, values: transition(ref.current.items[0], status),
  });
  await move('Done');
  const done = summarize(ref.current);
  assert.deepEqual([done.tasks[0].done, done.completed, done.remaining], [true, 1, 0]);
  await move('In Progress');
  await assert.rejects(move('Done'), /Offline/);
  const open = summarize(ref.current);
  assert.deepEqual([open.tasks[0].done, open.completed, open.remaining], [false, 0, 1]);
  assert.deepEqual(writes, ['Done', 'In Progress', 'Done']);
});

test('a retained save callback uses the latest snapshot and failed writes leave the reference intact', async () => {
  const ref = { current: emptyWorkspace() };
  const save = values => commitLatest(ref, async (data, patch) => ({
    ...data, settings: { ...data.settings, ...patch },
  }), values);
  await save({ name: 'Updated' });
  await save({ slug: 'updated' });
  assert.equal(ref.current.settings.name, 'Updated');
  assert.equal(ref.current.settings.slug, 'updated');
  const before = ref.current;
  await assert.rejects(commitLatest(ref, async () => { throw Error('Disk full'); }, {}));
  assert.equal(ref.current, before);
});

test('save errors give actionable guidance without exposing server error details', () => {
  assert.match(workspaceErrorMessage({ status: 401 }), /Sign in again/);
  assert.match(workspaceErrorMessage({ status: 403 }), /permission/);
  assert.match(workspaceErrorMessage({ status: 409 }), /Reload/);
  assert.match(workspaceErrorMessage({ status: 422 }), /values/);
  assert.match(workspaceErrorMessage({ status: 429 }), /Wait/);
  assert.match(workspaceErrorMessage(Error('sensitive server detail'), true), /connection/);
  assert.match(workspaceErrorMessage(Error('disk full')), /device storage/);
  assert.ok(!workspaceErrorMessage({ status: 500, message: 'secret' }, true).includes('secret'));
});

test('release configuration requires HTTPS and rejects example hosts, development supports local servers', () => {
  for (const origin of ['http://api.storyon.net', 'https://your-storyon-api.example', 'https://EXAMPLE.com.',
    'https://staging.example.org', 'https://example.invalid', 'https://localhost', 'https://api.test']) {
    assert.equal(configureWorkspace(origin), null);
  }
  assert.ok(configureWorkspace('https://api.storyon.net'));
  assert.ok(configureWorkspace('http://192.168.1.4:8000', true));
  assert.equal(configureWorkspace('http://localhost:8000/api/v1', true), null);
});

test('logout, stale cookie and second login never restore the previous account in the mock', async t => {
  const { accountService } = configureWorkspace('https://example.invalid', true);
  const second = { ...user, id: 'second' };
  const replies = [Response.json(user), new Response(null, { status: 204 }), new Response(null, { status: 401 }),
    Response.json(second), Response.json(user), Response.json(second)];
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(options.method + ' ' + new URL(url).pathname);
    assert.equal(options.credentials, 'include');
    return replies.shift();
  });
  let loads = 0;
  const service = { loadWorkspace: async () => ({ snapshot: ++loads }) };
  assert.equal((await restoreSession(accountService, service)).user.id, user.id);
  await accountService.signOut();
  assert.equal(calls[1], 'POST /api/v1/auth/logout');
  assert.equal(await restoreSession(accountService, service), null);
  const login = await accountService.authenticate(false, {});
  assert.equal(await restoreSession(accountService, service, login.id), null);
  assert.equal(loads, 1);
  assert.equal((await restoreSession(accountService, service, login.id)).data.snapshot, 2);
});

test('editing only the title preserves the Markdown body and rejects a concurrent title conflict', () => {
  const initial = { title: 'Original', preview: '    indented\n' };
  const form = { ...initial, title: 'Edited' };
  const { values } = prepareEditorValues('pages', form, initial, {}, editableFields('pages'));
  assert.equal(values.preview, initial.preview);
  assert.deepEqual(editedValues(initial, form, { ...initial, preview: 'New' }, values), { title: 'Edited' });
  assert.equal(editedValues(initial, form, { ...initial, title: 'Other' }, values), null);
});

test('invalid metrics and unsafe text, labels and numeric fields fail at the boundary', async () => {
  const service = createResourceService({ call: async () => ({ ...metrics, projects: [null] }) });
  await assert.rejects(service.analytics(), /Invalid analytics/);
  const item = { id: 'i', title: 'Work', project: 'p', status: 'Todo', priority: 'Low', labels: [] };
  for (const entry of [{ title: {} }, { id: 4 }, { labels: [null] }, { description: [] }, { estimate: 'a' }]) {
    assert.throws(() => fromApi('items', { ...item, ...entry }), /Invalid/);
  }
  assert.throws(() => fromApi('pages', { id: 'p', title: 'Page', body: {} }), /Invalid/);
  await assert.rejects(restoreSession({ getCurrentUser: async () => ({ ...user, email: {} }) }, {}), /Invalid account/);
});

test('a malformed or lost create reply is uncertain, never retried', async t => {
  const replies = [new Response(null, { status: 204 }), Response.json({}), new Response('bad')];
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    if (!replies.length) throw Error('Offline');
    return replies.shift();
  });
  const { service } = configureWorkspace('https://example.invalid', true);
  for (let i = 1; i <= 4; i++) {
    await assert.rejects(service.commit(emptyWorkspace(), { resource: 'pages', values: { title: 'T' } }), { outcomeUnknown: true });
    assert.equal(fetch.mock.callCount(), i);
  }
  assert.match(workspaceErrorMessage({ outcomeUnknown: true }), /check before/);
});

test('concurrent detail loads coalesce, survive unrelated writes, and never cross session boundaries', async () => {
  const ref = { current: { ...emptyWorkspace(), session: Symbol(), items: [{ id: 'a' }, { id: 'b' }] } };
  const requests = new Map();
  const pending = {};
  const service = { itemDetails: id => new Promise(resolve => { pending[id] = resolve; }) };
  const a = loadDetails(ref, requests, service, 'a');
  assert.equal(loadDetails(ref, requests, service, 'a'), a);
  const b = loadDetails(ref, requests, service, 'b');
  let finish;
  const commit = commitLatest(ref, current => new Promise(resolve => { finish = () => resolve({ ...current, items: [{ id: 'a' }, { id: 'b' }] }); }), {});
  pending.b({ comments: [2] });
  await b;
  finish();
  await commit;
  pending.a({ comments: [1] });
  await a;
  assert.deepEqual(ref.current.items.map(item => item.comments), [[1], [2]]);
  const stale = loadDetails(ref, requests, service, 'a');
  requests.get('a').controller.abort();
  ref.current = { ...emptyWorkspace(), session: Symbol(), items: [{ id: 'a' }] };
  pending.a({ comments: ['private'] });
  await stale;
  assert.deepEqual(ref.current.items, [{ id: 'a' }]);
  assert.equal(requests.size, 0);
});

test('discussion memory follows mounted owners and preserves unrelated item identity', () => {
  const a = { id: 'a', comments: [1], subtasks: [2], detailsLoaded: true };
  const b = { ...a, id: 'b' };
  const data = { items: [a, b] };
  const owners = new Map([['a', 2], ['b', 1]]);
  assert.equal(withoutClosedDetails(data, owners), data);
  owners.delete('b');
  const next = withoutClosedDetails(data, owners);
  assert.equal(next.items[0], a);
  assert.deepEqual(next.items[1].comments, []);
  assert.deepEqual(next.items[1].subtasks, []);
  assert.equal(next.items[1].detailsLoaded, false);
});

test('late reads and writes cannot enter a different session even with the same item ID', async () => {
  const snapshot = () => ({ ...emptyWorkspace(), session: Symbol(), items: [{ id: 'same' }] });
  const ref = { current: snapshot() };
  const requests = new Map();
  let finishRead, finishWrite;
  const read = loadDetails(ref, requests, {
    itemDetails: () => new Promise(resolve => { finishRead = resolve; }),
  }, 'same');
  const write = commitLatest(ref, () => new Promise(resolve => { finishWrite = resolve; }), {});
  const other = snapshot();
  ref.current = other;
  finishRead({ comments: ['private'] });
  finishWrite({ items: [] });
  assert.equal(await read, undefined);
  assert.equal(await write, null);
  assert.equal(ref.current, other);
  assert.equal(requests.size, 0);
});

test('detail permission failures take precedence over earlier offline failures', async () => {
  for (const status of [401, 403]) {
    const service = createResourceService({ async call(name) {
      if (name === 'listComments') throw Error('Offline');
      await Promise.resolve();
      throw Object.assign(Error('Denied'), { status });
    } });
    await assert.rejects(service.itemDetails('a'), { status });
  }
});

test('repeated detail visits release all history and reject malformed replies', async () => {
  const ref = { current: { session: Symbol(), items: [{ id: 'a' }] } };
  const requests = new Map();
  const service = { itemDetails: async () => ({ comments: [{ id: 'c' }], subtasks: [] }) };
  for (let i = 0; i < 100; i++) {
    await loadDetails(ref, requests, service, 'a');
    assert.equal(ref.current.items[0].comments.length, 1);
    ref.current = withoutClosedDetails(ref.current, new Map());
    assert.deepEqual(ref.current.items[0].comments, []);
    assert.equal(requests.size, 0);
  }
  const malformed = createResourceService({ call: async () => null });
  await assert.rejects(loadDetails(ref, requests, malformed, 'a'), /Invalid item details/);
  assert.equal(requests.size, 0);
  assert.equal(ref.current.items[0].detailsLoaded, false);
});
