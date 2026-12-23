import test from 'node:test';
import assert from 'node:assert/strict';
import { commitLatest, configureWorkspace, restoreSession, workspaceErrorMessage } from '../../src/workspace/session.js';
import { accountErrorMessage, canManageWorkspace } from '../../src/services/api/account.js';
import { createPayload, fromApi } from '../../src/services/api/resourceContracts.js';
import { createRemoteWorkspace, emptyWorkspace } from '../../src/services/api/remoteWorkspace.js';
import { editorOptions, initialEditorValues, prepareEditorValues, editableFields } from '../../src/utils/editor.js';
import { summarize } from '../../src/workspace/model.js';

const user = { id: 'me', display_name: 'Ada', email: 'ada@example.invalid' };
const metrics = { created: 0, completed: 0, active: 0, points: 0, average_lead_days: 0, projects: [] };

test('missing or invalid configuration never enables a device workspace', () => {
  for (const origin of [undefined, '', 'invalid', 'https://u:p@example.invalid', 'https://example.invalid/api/v1']) {
    assert.equal(configureWorkspace(origin), null);
  }
  assert.equal(configureWorkspace('https://example.invalid').service.remote, true);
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
  const item = { id: 'G-1', project: 'p', type: 'Bug', priority: 'High', status: 'Done', labels: [] };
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
  const { service, accountService } = configureWorkspace('https://example.invalid/');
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
    if (name === 'listItems') return [{ id: 'G-1', priority: 'Medium', labels: [] }];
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
