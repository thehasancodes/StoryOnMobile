import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackendClient, createRemoteWorkspaceService, endpointPath } from '../src/services/backend.js';
import { endpoints } from '../src/services/endpoints.js';
import { demoWorkspace } from '../src/data.js';

test('every declared endpoint resolves parameters and serializes query values', () => {
  assert.equal(Object.keys(endpoints).length, 123);
  for (const [name, endpoint] of Object.entries(endpoints)) {
    const params = Object.fromEntries([...endpoint.path.matchAll(/:([A-Za-z]+)/g)].map(match => [match[1], 'space /?&']));
    const path = endpointPath(name, params, { cursor: 'a&b', empty: undefined, limit: 20 });
    assert.ok(!path.includes(':'));
    assert.ok(path.endsWith('?cursor=a%26b&limit=20'));
    assert.ok(['GET', 'POST', 'PATCH', 'PUT', 'DELETE'].includes(endpoint.method));
    if (Object.keys(params).length) assert.throws(() => endpointPath(name), /Missing/);
  }
  assert.throws(() => endpointPath('missing'));
  assert.throws(() => endpointPath('workspaceSnapshot', { workspaceId: '..' }), /Invalid/);
});

test('API client sends session headers, mutation keys and abort signals without automatic retries', async t => {
  const signal = new AbortController().signal;
  const responses = [Response.json({ data: { id: 'a' }, meta: { cursor: 'next' } }),
    Response.json({ error: { code: 'CONFLICT', request_id: 'r1' } }, { status: 409 })];
  const fetch = t.mock.method(globalThis, 'fetch', async () => responses.shift());
  const api = createBackendClient({ origin: 'https://example.invalid', getHeaders: async () => ({ Authorization: 'Bearer test-only' }) });
  const result = await api.call('createView', { params: { workspaceId: 'ws' }, body: { name: 'View' }, signal, idempotencyKey: 'mutation-1' });
  assert.equal(result.meta.cursor, 'next');
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, 'https://example.invalid/api/v1/workspaces/ws/saved-views');
  assert.equal(options.method, 'POST');
  assert.equal(options.headers.Authorization, 'Bearer test-only');
  assert.equal(options.headers['Idempotency-Key'], 'mutation-1');
  assert.equal(options.signal, signal);
  assert.deepEqual(JSON.parse(options.body), { name: 'View' });
  await assert.rejects(api.call('deleteView', { params: { viewId: 'v' } }), { status: 409, code: 'CONFLICT', requestId: 'r1' });
  assert.equal(fetch.mock.callCount(), 2);
});

test('remote workspace service requires canonical snapshots and sends expected revisions', async () => {
  const data = { ...demoWorkspace(), schemaVersion: 4, revision: 1, itemEvents: [], transfers: [] };
  const calls = [];
  const api = { async call(name, options) { calls.push({ name, options }); return { data: { ...data, revision: calls.length } }; } };
  const service = createRemoteWorkspaceService(api, 'ws');
  const loaded = await service.loadWorkspace();
  const next = await service.commit(loaded, { resource: 'settings', values: { name: 'Changed' }, operation: 'save' });
  assert.equal(next.revision, 2);
  assert.equal(calls[1].name, 'workspaceChange');
  assert.equal(calls[1].options.body.expectedRevision, 1);
  assert.equal(calls[1].options.idempotencyKey, calls[1].options.body.clientMutationId);
  const broken = createRemoteWorkspaceService({ async call() { return { data: {} }; } }, 'ws');
  await assert.rejects(broken.loadWorkspace(), /Invalid workspace/);
  const denied = createRemoteWorkspaceService({ async call() { throw Error('Forbidden'); } }, 'ws');
  await assert.rejects(denied.commit(data, {}), /Forbidden/);
});
