import test from 'node:test';
import assert from 'node:assert/strict';
import { legacyWorkspace } from '../fixtures/workspace.js';
import { filterAudit, initiativeScope, weeklyEffort } from './reporting.js';
import { applicableFields, validateCustomValues } from '../../src/utils/workFeatures.js';
import { exportDocument, reviewImport } from './transfers.js';
import { publicPageUrl } from './publishing.js';
import { createWorkspaceStorage, migrateWorkspace } from './workspaceStorage.js';
import { prepareEditorValues } from '../../src/utils/editor.js';

test('weekly effort uses Monday UTC boundaries and historical project identity', () => {
  const data = legacyWorkspace();
  data.logs = [
    { item: 'WEB-1', projectId: 'web', seconds: 60, recordedAt: '2026-12-20T23:59:59Z' },
    { item: 'WEB-1', projectId: 'mobile', seconds: 120, recordedAt: '2026-12-21T00:00:00Z' },
    { item: 'WEB-2', projectId: 'mobile', seconds: 180, recordedAt: '2026-12-21T01:00:00Z' },
    { item: 'WEB-1', seconds: 600, date: 'Yesterday' },
  ];
  const report = weeklyEffort(data);
  assert.equal(report.seconds, 360);
  assert.equal(report.undated, 1);
  assert.deepEqual([...new Set(report.rows.map(row => row.week))], ['2026-12-21', '2026-12-14']);
  assert.equal(report.rows.filter(row => row.projectId === 'mobile').reduce((sum, row) => sum + row.seconds, 0), 300);
});

test('custom values validate required/type/options while initiatives roll up only selected projects', () => {
  const data = legacyWorkspace();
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

test('imports validate mappings and exports escape text and honor scope', () => {
  const mapping = { Summary: 'Title', Labels: 'Labels' };
  assert.equal(reviewImport(mapping).items, 3);
  assert.equal(reviewImport(mapping).labels, 5);
  assert.ok(reviewImport({ Summary: 'Title', Labels: 'Title' }).errors.length);
  assert.ok(reviewImport({ Summary: 'Ignore' }).errors.length);
  const data = legacyWorkspace();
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
  const data = { ...legacyWorkspace(), schemaVersion: 3 };
  const raw = JSON.stringify(data);
  const key = 'guildboard:demo:v1';
  const entries = new Map([[key, raw]]);
  const service = createWorkspaceStorage({ async getItem(key) { return entries.get(key) ?? null; }, async setItem(key, value) { entries.set(key, value); } }, legacyWorkspace);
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
