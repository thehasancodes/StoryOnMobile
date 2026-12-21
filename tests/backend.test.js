import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createBackendClient, endpointPath } from '../src/services/backend.js';
import { endpoints } from '../src/services/endpoints.js';
import { createPayload, createResourceService, fromApi } from '../src/services/resourceContracts.js';
import { createAccountService } from '../src/services/account.js';
import { demoWorkspace } from '../src/data.js';

test('catalogue only contains routes implemented by StoryOn and safely encodes IDs', () => {
  const reference = new URL('../../StoryOn/backend/src/routes/mod.rs', import.meta.url);
  const source = existsSync(reference) ? readFileSync(reference, 'utf8') : '';
  const fixture = JSON.parse(readFileSync(new URL('./fixtures/storyon-routes.json', import.meta.url), 'utf8'));
  for (const [name, endpoint] of Object.entries(endpoints)) {
    const canonical = '/api/v1' + endpoint.path.replace(/:id/g, '{id}');
    const routes = [...source.matchAll(/"(\/api\/v1[^" ]+)"/g)].map(match => match[1].replace(/\{[^}]+\}/g, '{id}'));
    assert.ok((source ? routes : fixture).includes(canonical), name);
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
  const api = createBackendClient({ origin: 'https://example.invalid' });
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
  const data = demoWorkspace();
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
  assert.equal(fromApi('pages', { preview: 'Truncated', body: 'Full body' }).preview, 'Full body');
});

test('resource services use dedicated collaboration and mutation contracts', async () => {
  const calls = [];
  const api = { async call(name, options) {
    calls.push({ name, options });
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
  await service.deleteItem('WEB-1');
  assert.equal(calls.at(-1).name, 'deleteItem');
  await service.deleteMember('member');
  assert.equal(calls.at(-1).name, 'deleteMember');
  await createAccountService(api).authenticate(true, { email: 'sample@example.com', display_name: 'Sample', password: 'sample-only-password' });
  assert.equal(calls.at(-1).name, 'postAuthRegister');
  assert.equal(calls.at(-1).options.body.display_name, 'Sample');
});
