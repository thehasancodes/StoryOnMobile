import test from 'node:test';
import assert from 'node:assert/strict';
import { demoWorkspace, statuses } from '../src/data.js';
import { editorOptions, initialEditorValues, prepareEditorValues } from '../src/editor.js';

test('new item defaults preserve route values and keep fresh collection fields', () => {
  const { projects } = demoWorkspace();
  const first = initialEditorValues('items', null, { status: 'In Progress', day: '2027-01-01', project: 'mobile' }, projects);
  assert.equal(first.status, 'In Progress');
  assert.equal(first.due, '2027-01-01');
  assert.equal(first.project, 'mobile');
  assert.equal(first.cycleId, '');
  const second = initialEditorValues('items', null, { status: 'unknown', project: 'missing' }, projects);
  assert.equal(second.status, 'Todo');
  assert.equal(second.project, projects[0].id);
  assert.notEqual(first.comments, second.comments);
  assert.notEqual(first.files, second.files);
});

test('item editing preserves conversations and converts labels and status as before', () => {
  const data = demoWorkspace();
  const record = data.items[0];
  const form = initialEditorValues('items', record, {}, data.projects);
  form.customValues = { '1': 'High', '3': 'Staging' };
  form.labels = ' frontend, urgent, , review ';
  form.status = 'Done';
  form.estimate = '8';
  form.comments = [{ text: 'A stale editor copy' }];
  const { values, error } = prepareEditorValues('items', form, record, data);
  assert.equal(error, '');
  assert.deepEqual(values.labels, ['frontend', 'urgent', 'review']);
  assert.equal(values.estimate, 8);
  assert.equal(values.previous, record.status);
  for (const field of ['comments', 'subtasks', 'relations', 'files', 'id']) assert.equal(Object.hasOwn(values, field), false);
  assert.equal(record.status, 'In Progress');
  assert.deepEqual(record.comments, []);
});

test('editor retains validation messages, numeric bounds and optional planning links', () => {
  const data = demoWorkspace();
  const record = data.items[0];
  const form = initialEditorValues('items', record, {}, data.projects);
  form.customValues = { '1': 'High', '3': 'Staging' };
  const validate = patch => prepareEditorValues('items', { ...form, ...patch }, record, data);
  assert.equal(validate({ title: ' ' }).error, 'Title is required.');
  assert.equal(validate({ estimate: '-1' }).error, 'Invalid Points');
  assert.equal(validate({ estimate: 'Infinity' }).error, 'Invalid Points');
  assert.equal(validate({ due: '2027-02-29' }).error, 'Enter a real date as YYYY-MM-DD.');
  assert.equal(validate({ due: '', labels: '', cycleId: '', moduleId: '', releaseId: '' }).error, '');
  const milestone = data.milestones[0];
  assert.equal(prepareEditorValues('milestones', { ...milestone, progress: 101 }, milestone, data).error, 'Invalid Progress (%)');
});

test('project keys still normalize and reject duplicates except on their own record', () => {
  const data = demoWorkspace();
  const project = data.projects[0];
  assert.equal(prepareEditorValues('projects', { name: 'Test', key: 'doc', description: '' }, null, data).values.key, 'DOC');
  assert.match(prepareEditorValues('projects', { name: 'Test', key: 'web' }, null, data).error, /unique key/);
  assert.equal(prepareEditorValues('projects', { ...project, key: 'web' }, project, data).error, '');
});

test('planning editor retains date rules and only sends editable fields', () => {
  const data = demoWorkspace();
  const cycle = data.cycles[0];
  const form = { ...cycle, name: ' Updated cycle ', startDate: '2026-12-31', endDate: '2027-01-10' };
  const { error, values } = prepareEditorValues('cycles', form, cycle, data);
  assert.equal(error, '');
  assert.equal(values.name, 'Updated cycle');
  assert.equal(Object.hasOwn(values, 'progress'), false);
  assert.equal(Object.hasOwn(values, 'dates'), false);
  assert.match(prepareEditorValues('cycles', { ...form, endDate: '' }, cycle, data).error, /both/);
  assert.match(prepareEditorValues('cycles', { ...form, endDate: '2026-12-01' }, cycle, data).error, /on or after/);
});

test('editor options retain IDs for items, names for planning projects and resource-specific statuses', () => {
  const data = demoWorkspace();
  const items = editorOptions('items', data, data.projects);
  assert.deepEqual(items.project[0], [data.projects[0].id, data.projects[0].name]);
  assert.deepEqual(items.cycleId[0], ['', 'Unassigned']);
  assert.deepEqual(items.status, statuses);
  assert.deepEqual(editorOptions('cycles', data, data.projects).status, ['Upcoming', 'Current', 'Completed']);
  assert.deepEqual(editorOptions('desk', data, data.projects).status, ['New', 'In progress', 'Waiting', 'Resolved']);
  assert.deepEqual(editorOptions('modules', data, data.projects).project[0], [data.projects[0].name, data.projects[0].name]);
});
