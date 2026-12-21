import test from 'node:test';
import assert from 'node:assert/strict';
import { demoWorkspace } from '../src/data.js';
import { applyChange, dateKey, matches, summarize, transition } from '../src/model.js';
import { request } from '../src/services/api.js';

test('completing and reopening a quest restores its status and both dashboard counts', () => {
  const data = demoWorkspace();
  const item = data.items[0];
  const move = (state, values) => applyChange(state, { resource: 'items', id: item.id, values });
  const done = move(data, transition(item, 'Done'));
  assert.equal(summarize(done).completed, summarize(data).completed + 1);
  assert.equal(summarize(done).remaining, summarize(data).remaining - 1);
  assert.equal(summarize(done).campaigns[0].done, summarize(data).campaigns[0].done + 1);
  assert.equal(item.status, 'In Progress');
  const reopened = move(done, transition(done.items[0], done.items[0].previous));
  assert.deepEqual(summarize(reopened).campaigns, summarize(data).campaigns);
  assert.equal(reopened.items[0].status, item.status);
});

test('create, edit and reload preserve item IDs and isolate conversations', () => {
  const data = demoWorkspace();
  const created = applyChange(data, { resource: 'items', values: { ...data.items[0], id: undefined } });
  const id = created.items[0].id;
  assert.ok(id.startsWith('WEB-'));
  assert.equal(new Set(created.items.map(i => i.id)).size, created.items.length);
  const edited = applyChange(created, { resource: 'items', id, values: { comments: [{ text: 'Ready' }] } });
  const saved = JSON.parse(JSON.stringify(edited));
  assert.equal(saved.items[0].comments[0].text, 'Ready');
  assert.equal(saved.items[1].comments.length, 0);
  assert.throws(() => applyChange(data, { resource: 'items', id: 'missing', values: {} }));
});

test('saved filters combine label, status and linked project rules', () => {
  const { items, projects } = demoWorkspace();
  const rules = [
    { field: 'labels', operator: 'contains', value: 'URGENT' },
    { field: 'status', operator: 'is not', value: 'Done' },
    { field: 'project', operator: 'is', value: 'Website Redesign' },
  ];
  assert.deepEqual(items.filter(i => matches(i, rules, projects)).map(i => i.id), ['WEB-142']);
});

test('deadlines cross the year boundary in local time', () => {
  const day = new Date(2026, 11, 31, 0, 1);
  assert.equal(dateKey(day), '2026-12-31');
  assert.equal(demoWorkspace(day).items[1].due, '2027-01-01');
});

test('notification state, timer and worklog are saved together with their changes', () => {
  const data = demoWorkspace();
  const read = applyChange(data, { resource: 'notifications', id: '*', values: { read: true } });
  assert.ok(read.notifications.every(n => n.read));
  assert.ok(data.notifications.some(n => !n.read));
  const running = applyChange(read, { resource: 'timer', values: { item: 'WEB-142', start: 10 } });
  const stopped = applyChange(running, { resource: 'logs', values: { item: 'WEB-142', seconds: 20, fromTimer: true } });
  assert.equal(stopped.timer, null);
  assert.equal(stopped.logs.length, 1);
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


test('deleting work items and members preserves unrelated data and updates summaries', () => {
  const data = demoWorkspace();
  const item = data.items[0];
  data.items[1].relations = [item.id];
  const next = applyChange(data, { resource: 'items', id: item.id, values: {}, operation: 'delete' });
  assert.ok(!next.items.some(row => row.id === item.id));
  assert.deepEqual(next.items[0].relations, []);
  assert.equal(summarize(next).remaining, summarize(data).remaining - 1);
  assert.equal(data.items.length, next.items.length + 1);
  assert.deepEqual(next.pages, data.pages);
  const removed = applyChange(next, { resource: 'members', id: data.members[0].id, values: {}, operation: 'delete' });
  assert.equal(removed.members.length, data.members.length - 1);
  assert.deepEqual(removed.items, next.items);
});
