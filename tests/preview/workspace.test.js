import test from 'node:test';
import assert from 'node:assert/strict';
import { demoWorkspace } from '../../src/services/preview/data.js';
import { applyChange } from '../../src/services/preview/localChanges.js';
import { uniqueId } from '../../src/services/preview/ids.js';
import { createPreviewWorkspace } from '../../src/services/preview/previewWorkspace.js';
import { dateKey, matches, summarize, transition } from '../../src/workspace/model.js';
import { analytics } from '../legacy/reporting.js';

test('preview sessions keep changes in memory and never call the API', async t => {
  const requests = t.mock.method(globalThis, 'fetch', async () => assert.fail('Unexpected network request'));
  const first = createPreviewWorkspace();
  const second = createPreviewWorkspace();
  const data = await first.service.loadWorkspace();
  const project = data.projects[0];
  const next = await first.service.commit(data, { resource: 'projects', id: project.id, operation: 'delete' });
  assert.ok(!next.projects.some(row => row.id === project.id));
  assert.ok(!next.items.some(row => row.project === project.id));
  assert.equal(await first.service.loadWorkspace(), next);
  assert.ok((await second.service.loadWorkspace()).projects.some(row => row.id === project.id));
  await first.accountService.signOut();
  await assert.rejects(first.accountService.getCurrentUser(), { status: 401 });
  assert.equal((await second.accountService.getCurrentUser()).id, 'preview');
  assert.equal(requests.mock.callCount(), 0);
});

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

test('milestone completion date persists through edits and clears on reopening', () => {
  let data = demoWorkspace();
  const now = Date.parse('2026-12-20T10:00:00Z');
  const change = (values, time = now) => { data = applyChange(data, { resource: 'milestones', id: '2', values }, time); };
  change({ progress: 100 });
  assert.equal(data.milestones[1].completedAt, '2026-12-20T10:00:00.000Z');
  change({ progress: 100, title: 'Renamed' }, now + 1000);
  assert.equal(data.milestones[1].completedAt, '2026-12-20T10:00:00.000Z');
  change({ progress: 50 });
  assert.equal(data.milestones[1].completedAt, null);
  change({ progress: 100 }, now + 2000);
  assert.equal(data.milestones[1].completedAt, '2026-12-20T10:00:02.000Z');
  assert.equal(data.milestones[0].completedAt, undefined);
});

test('invalid planning dates cannot be saved to the preview', () => {
  assert.throws(() => applyChange(demoWorkspace(), { resource: 'cycles', id: '1', values: { endDate: '2026-02-30' } }));
});

test('safe IDs cannot collide with mixed legacy IDs or writes at the same millisecond', () => {
  assert.equal(uniqueId([{ id: 10 }, { id: '10-1' }], '', 10), '10-2');
  let data = demoWorkspace();
  for (let i = 0; i < 5; i++) data = applyChange(data, { resource: 'pages', values: { title: 'Page' } }, 100);
  assert.equal(new Set(data.pages.map(row => row.id)).size, data.pages.length);
  assert.equal(new Set(data.audit.map(row => row.id)).size, data.audit.length);
  assert.throws(() => applyChange(data, { resource: '__proto__', values: {} }));
});

test('delete and unlink changes preserve unrelated records and append an audit entry', () => {
  let data = demoWorkspace();
  data = applyChange(data, { resource: 'views', values: { name: 'One', rules: [] } }, 100);
  const id = data.views[0].id;
  data = applyChange(data, { resource: 'views', values: { name: 'Two', rules: [] } }, 100);
  data = applyChange(data, { resource: 'views', id, values: {}, operation: 'delete' }, 100);
  assert.equal(data.views.length, 1);
  assert.equal(data.views[0].name, 'Two');
  assert.equal(data.audit[0].category, 'views');
  const item = data.items[0];
  data = applyChange(data, { resource: 'items', id: item.id, values: { files: ['keep.pdf'], subtasks: [], relations: [] } });
  assert.deepEqual(data.items[0].files, ['keep.pdf']);
  assert.deepEqual(data.items[1], demoWorkspace().items[1]);
  assert.ok(!applyChange(data, { resource: 'items', id: item.id, values: {}, operation: 'delete' }).items.some(row => row.id === item.id));
});

test('recorded trends reconcile with status events, reopenings, velocity and first-completion lead time', () => {
  let data = demoWorkspace();
  const start = Date.parse('2026-12-21T00:00:00Z');
  data = applyChange(data, { resource: 'items', values: { ...data.items[0], status: 'Todo', estimate: 5, cycleId: '1' } }, start);
  const id = data.items[0].id;
  const move = (status, days) => { data = applyChange(data, { resource: 'items', id, values: { status } }, start + days * 86400000); };
  move('Done', 2); move('Done', 2); move('Todo', 3); move('Done', 4);
  assert.equal(data.itemEvents.length, 4);
  const report = analytics(data, '2026-12-21', '2026-12-25');
  assert.equal(report.created, 1);
  assert.equal(report.completed, 2);
  assert.equal(report.uniqueCompleted, 1);
  assert.equal(report.velocity[0].points, 5);
  assert.equal(report.leadTime, 2);
  assert.equal(report.leadTimeSamples, 1);
  assert.equal(analytics(data, '2026-12-25', '2026-12-25').leadTime, null);
  assert.equal(analytics(data, '2026-12-21', '2026-12-25', 'mobile').completed, 0);
  assert.equal(analytics(data, 'invalid', '2026-12-25'), null);
  assert.equal(data.items[0].createdAt, '2026-12-21T00:00:00.000Z');
});
