import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createBackendClient, endpointPath, request } from '../../src/services/api/client.js';
import { endpoints } from '../../src/services/api/endpoints.js';
import { createPayload, createResourceService, fromApi } from '../../src/services/api/resourceContracts.js';
import { createAccountService } from '../../src/services/api/account.js';
import { workspaceFixture } from '../fixtures/workspace.js';

test('catalogue matches StoryOn methods and paths in both directions and safely encodes IDs', () => {
  const reference = new URL('../../../StoryOn/backend/src/routes/mod.rs', import.meta.url);
  const source = existsSync(reference) ? readFileSync(reference, 'utf8') : '';
  const fixture = JSON.parse(readFileSync(new URL('../fixtures/storyon-routes.json', import.meta.url), 'utf8'));
  if (source) {
    const routes = source.split('.layer(')[0].split('.route(').slice(1).flatMap(route => {
      const path = route.split('"')[1].replace(/\{[^}]+\}/g, '{id}');
      return [...route.matchAll(/\b(get|post|patch|delete|put)\(/g)].map(([, method]) => method.toUpperCase() + ' ' + path);
    });
    assert.deepEqual(routes.sort(), fixture);
  }
  const actual = Object.values(endpoints).map(({ method, path }) => method + ' /api/v1' + path.replace(/:id/g, '{id}'));
  assert.deepEqual(actual.sort(), fixture);
  for (const [name, endpoint] of Object.entries(endpoints)) {
    const path = endpointPath(name, { id: 'WEB /?&' }, { cursor: 'a&b', empty: undefined });
    assert.ok(path.endsWith('?cursor=a%26b'));
    if (endpoint.path.includes(':id')) {
      assert.ok(path.includes('WEB%20%2F%3F%26'));
      assert.throws(() => endpointPath(name), /Missing/);
    }
  }
  assert.throws(() => endpointPath('workspaceSnapshot'));
  assert.throws(() => endpointPath('deleteItem', { id: '..' }), /Invalid/);
});

test('transport uses cookie credentials and plain StoryOn responses, preserves errors and never retries', async t => {
  const responses = [Response.json([{ id: 'project' }]), Response.json({ error: 'Authentication required' }, { status: 401 }),
    new Response(null, { status: 204 }), new Response('invalid')];
  const fetch = t.mock.method(globalThis, 'fetch', async () => responses.shift());
  const api = createBackendClient({ origin: 'https://example.invalid', development: true });
  assert.deepEqual(await api.call('listProjects'), [{ id: 'project' }]);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, 'https://example.invalid/api/v1/projects');
  assert.equal(options.credentials, 'include');
  await assert.rejects(api.call('getMe'), { status: 401, message: 'Authentication required' });
  assert.equal(await api.call('postAuthLogout'), null);
  await assert.rejects(api.call('listProjects'), /Invalid server response/);
  assert.equal(fetch.mock.callCount(), 4);
  assert.throws(() => createBackendClient({ origin: 'https://example.invalid/api' }));
});

test('creation maps supported fields and refuses ambiguous IDs without sending local data', () => {
  const data = workspaceFixture();
  const item = { ...data.items[0], cycleId: 'cycle', moduleId: 'module', releaseId: 'old-release', customValues: { secret: 'local' } };
  const payload = createPayload('items', item, data);
  assert.equal(payload.project_id, 'web');
  assert.equal(payload.assignee_id, '1');
  assert.equal(payload.cycle_id, 'cycle');
  assert.equal(payload.item_type, 'Bug');
  assert.equal(payload.due_date, item.due);
  for (const key of ['releaseId', 'customValues', 'comments', 'files', 'id']) assert.ok(!Object.hasOwn(payload, key));
  assert.equal(createPayload('items', { ...item, assignee: 'Unassigned' }, data).assignee_id, null);
  assert.throws(() => createPayload('items', { ...item, assignee: 'Missing' }, data));
  assert.throws(() => createPayload('desk', {}, data));
  assert.deepEqual(createPayload('pages', { title: 'Page', preview: 'Full body', category: 'Wiki' }, data), { title: 'Page', body: 'Full body', category: 'Wiki' });
  assert.equal(fromApi('pages', { id: 'p', title: 'Page', preview: 'Truncated', body: 'Full body' }).preview, 'Full body');
});

test('resource services use dedicated collaboration and mutation contracts', async () => {
  const calls = [];
  const api = { async call(name, options) {
    calls.push({ name, options });
    if (name === 'updateSubtask') return { id: 's', title: 'Task', completed: false };
    if (name === 'createComment') return { id: 'c2', body: 'Ready' };
    if (name === 'listComments') return [{ id: 'c', body: 'Hello', author: 'Alice', created_at: '2026-12-21' }];
    if (name === 'listSubtasks') return [{ id: 's', title: 'Task', completed: true }];
    return {};
  } };
  const service = createResourceService(api);
  const details = await service.itemDetails('WEB-1');
  assert.equal(details.comments[0].text, 'Hello');
  assert.equal(details.subtasks[0].done, true);
  await service.addComment('WEB-1', 'Ready');
  assert.deepEqual(calls.at(-1), { name: 'createComment', options: { params: { id: 'WEB-1' }, body: { body: 'Ready' } } });
  await service.toggleSubtask('s', false);
  assert.deepEqual(calls.at(-1).options.body, { completed: false });
  await service.readNotification('*');
  assert.equal(calls.at(-1).name, 'readAllNotifications');
  await createAccountService(api).authenticate(true, { email: 'sample@example.com', display_name: 'Sample', password: 'sample-only-password' });
  assert.equal(calls.at(-1).name, 'postAuthRegister');
  assert.equal(calls.at(-1).options.body.display_name, 'Sample');
});

test('API transport preserves metadata and rejects forbidden or malformed responses without retrying', async t => {
  const response = { data: [], meta: { cursor: 'next' } };
  const responses = [Response.json(response), Response.json({ error: { code: 'DENIED' } }, { status: 403 }),
    new Response('invalid'), new Response(null, { status: 204 })];
  const fetch = t.mock.method(globalThis, 'fetch', async () => responses.shift());
  const call = () => request('https://example.invalid/', '/workspaces');
  assert.deepEqual(await call(), response);
  assert.equal(fetch.mock.calls[0].arguments[0], 'https://example.invalid/api/v1/workspaces');
  await assert.rejects(call, { status: 403, code: 'DENIED' });
  await assert.rejects(call, { status: 200 });
  assert.equal(await call(), null);
  assert.equal(fetch.mock.callCount(), 4);
});

test('aborting a read forwards cancellation to fetch and removes its listener', async t => {
  const controller = new AbortController();
  const remove = t.mock.method(controller.signal, 'removeEventListener');
  t.mock.method(globalThis, 'fetch', (_, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(Error('cancelled')));
  }));
  const client = createBackendClient({ origin: 'https://api.storyon.net' });
  const pending = client.call('listItems', { signal: controller.signal });
  await Promise.resolve();
  controller.abort();
  await assert.rejects(pending, /cancelled/);
  assert.equal(remove.mock.callCount(), 1);
});
