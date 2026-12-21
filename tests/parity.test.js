import test from 'node:test';
import assert from 'node:assert/strict';
import { demoWorkspace } from '../src/data.js';
import { applyChange } from '../src/model.js';
import { uniqueId } from '../src/ids.js';
import { analytics, filterAudit, initiativeScope, weeklyEffort } from '../src/reporting.js';
import { applicableFields, groupedWork, searchCommands, validateCustomValues } from '../src/workFeatures.js';
import { exportDocument, reviewImport } from '../src/transfers.js';
import { formatMarkdown, inlineMarkdown, markdownBlocks } from '../src/markdown.js';
import { sections, slug } from '../src/menu.js';
import { publicPageUrl } from '../src/publishing.js';
import { createWorkspaceStorage, migrateWorkspace } from '../src/services/workspaceStorage.js';
import { commitLatest } from '../src/services/workspaceMutations.js';
import { prepareEditorValues } from '../src/editor.js';

test('safe IDs cannot collide with mixed legacy IDs or writes at the same millisecond', () => {
  assert.equal(uniqueId([{ id: 10 }, { id: '10-1' }], '', 10), '10-2');
  let data = demoWorkspace();
  for (let i = 0; i < 5; i++) data = applyChange(data, { resource: 'pages', values: { title: 'Page' } }, 100);
  assert.equal(new Set(data.pages.map(row => row.id)).size, data.pages.length);
  assert.equal(new Set(data.audit.map(row => row.id)).size, data.audit.length);
  assert.throws(() => applyChange(data, { resource: '__proto__', values: {} }));
});

test('a retained save callback uses the latest snapshot and failed writes leave the reference intact', async () => {
  const ref = { current: demoWorkspace() };
  const save = change => commitLatest(ref, async (data, update) => applyChange(data, update, 100), change);
  await save({ resource: 'settings', values: { name: 'Updated' } });
  await save({ resource: 'settings', values: { slug: 'updated' } });
  assert.equal(ref.current.settings.name, 'Updated');
  assert.equal(ref.current.settings.slug, 'updated');
  const before = ref.current;
  await assert.rejects(commitLatest(ref, async () => { throw Error('Disk full'); }, {}));
  assert.equal(ref.current, before);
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

test('weekly effort uses Monday UTC boundaries and historical project identity', () => {
  const data = demoWorkspace();
  data.logs = [
    { item: 'WEB-142', projectId: 'web', seconds: 60, recordedAt: '2026-12-20T23:59:59Z' },
    { item: 'WEB-142', projectId: 'api', seconds: 120, recordedAt: '2026-12-21T00:00:00Z' },
    { item: 'WEB-141', projectId: 'api', seconds: 180, recordedAt: '2026-12-21T01:00:00Z' },
    { item: 'WEB-142', seconds: 600, date: 'Yesterday' },
  ];
  const report = weeklyEffort(data);
  assert.equal(report.seconds, 360);
  assert.equal(report.undated, 1);
  assert.deepEqual([...new Set(report.rows.map(row => row.week))], ['2026-12-21', '2026-12-14']);
  assert.equal(report.rows.filter(row => row.projectId === 'api').reduce((sum, row) => sum + row.seconds, 0), 300);
});

test('custom values validate required/type/options while initiatives roll up only selected projects', () => {
  const data = demoWorkspace();
  const fields = [{ id: 'severity', name: 'Severity', type: 'Dropdown', used: 'Bug', required: true, options: 'High, Low' },
    { id: 'cost', name: 'Cost', type: 'Number', used: 'All work items' }];
  assert.equal(applicableFields(fields, 'Task').length, 1);
  assert.match(validateCustomValues(fields, 'Bug', {}, data), /required/);
  assert.match(validateCustomValues(fields, 'Bug', { severity: 'Other' }, data), /valid/);
  assert.match(validateCustomValues(fields, 'Bug', { severity: 'High', cost: 'no' }, data), /number/);
  assert.equal(validateCustomValues(fields, 'Bug', { severity: 'Low', cost: '0' }, data), '');
  const scope = initiativeScope(data, { projectIds: ['web', 'web'] });
  assert.equal(scope.projects.length, 1);
  assert.equal(scope.total, data.items.filter(item => item.project === 'web').length);
  assert.equal(scope.completed, data.items.filter(item => item.project === 'web' && item.status === 'Done').length);
  const form = { name: 'Initiative', owner: 'Mira', projectIds: ['web'] };
  assert.deepEqual(prepareEditorValues('initiatives', form, null, data).values.projectIds, ['web']);
});

test('grouping preserves each work item exactly once and command search covers 14 destinations', () => {
  const data = demoWorkspace();
  assert.equal(sections.length, 14);
  assert.equal(new Set(sections.map(slug)).size, 14);
  for (const group of ['None', 'Status', 'Priority', 'Assignee', 'Project']) {
    assert.deepEqual(groupedWork(data.items, group, data.projects).map(row => row.id).sort(), data.items.map(item => item.id).sort());
  }
  assert.equal(searchCommands(data, sections, 'AI lab').length, 0);
  assert.ok(searchCommands(data, sections, 'Create page').some(row => row.action === 'create'));
  assert.ok(searchCommands(data, sections, 'Guild handbook').some(row => row.action === 'page'));
});

test('Markdown formatting respects selection and renderer only creates http links', () => {
  assert.equal(formatMarkdown('one two', { start: 4, end: 7 }, 'Bold').text, 'one **two**');
  assert.equal(formatMarkdown('', { start: 0, end: 0 }, 'Heading').text, '## text');
  assert.equal(inlineMarkdown('[ok](https://example.com)')[0].type, 'link');
  assert.equal(inlineMarkdown('[bad](javascript:alert(1))')[0].type, 'text');
  assert.equal(inlineMarkdown('**bold**')[0].text, 'bold');
  assert.equal(markdownBlocks('## Title\n```\n**literal**\n```')[1].code, true);
});

test('imports validate mappings and exports escape text and honor scope', () => {
  const mapping = { Summary: 'Title', Labels: 'Labels' };
  assert.equal(reviewImport(mapping).items, 3);
  assert.equal(reviewImport(mapping).labels, 5);
  assert.ok(reviewImport({ Summary: 'Title', Labels: 'Title' }).errors.length);
  assert.ok(reviewImport({ Summary: 'Ignore' }).errors.length);
  const data = demoWorkspace();
  data.items[0].title = '=SUM(1,2) <tag> & "quote"';
  const csv = exportDocument(data, 'CSV', 'web');
  assert.equal(csv.count, 3);
  assert.match(csv.content, /'=SUM/);
  assert.match(csv.content, /""quote""/);
  const excel = exportDocument(data, 'Excel', 'web');
  assert.equal(excel.extension, 'xml');
  assert.match(excel.content, /&lt;tag&gt; &amp; &quot;quote&quot;/);
  assert.ok(!excel.content.includes('ss:Formula'));
  assert.equal(JSON.parse(exportDocument(data, 'JSON', 'mobile').content).length, 3);
});

test('audit filters combine category, text and dates without inventing legacy timestamps', () => {
  const rows = [{ actor: 'Mira', action: 'updated items', target: 'Work', category: 'items', at: '2026-12-21T00:00:00Z' },
    { actor: 'Mira', action: 'old', target: 'Work', time: 'Yesterday' }];
  assert.equal(filterAudit(rows, { query: 'mira' }).length, 2);
  assert.equal(filterAudit(rows, { query: 'work', category: 'items', from: '2026-12-21', to: '2026-12-21' }).length, 1);
  assert.equal(filterAudit(rows, { from: '2026-12-22' }).length, 0);
});

test('v3 migration preserves records, records no fabricated history, and backs up before overwriting', async () => {
  const data = { ...demoWorkspace(), schemaVersion: 3 };
  const raw = JSON.stringify(data);
  const key = 'guildboard:demo:v1';
  const entries = new Map([[key, raw]]);
  const service = createWorkspaceStorage({ async getItem(key) { return entries.get(key) ?? null; }, async setItem(key, value) { entries.set(key, value); } }, demoWorkspace);
  const next = await service.loadWorkspace();
  assert.equal(next.schemaVersion, 4);
  assert.deepEqual(next.itemEvents, []);
  assert.deepEqual(next.transfers, []);
  assert.deepEqual(next.items, data.items);
  assert.equal(entries.get('guildboard:demo:before-parity-v4'), raw);
  assert.equal(migrateWorkspace(next), next);
  assert.deepEqual(await service.loadWorkspace(), next);
  assert.match(publicPageUrl(next, next.pages[0]), /^https:\/\/storyon\.example\/p\//);
});
