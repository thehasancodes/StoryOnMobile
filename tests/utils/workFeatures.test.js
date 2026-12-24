import test from 'node:test';
import assert from 'node:assert/strict';
import { dropLane, groupedWork, laneStep, laneWidth, searchCommands } from '../../src/utils/workFeatures.js';
import { firstMatching, summarize } from '../../src/workspace/model.js';
import { sections, slug } from '../../src/navigation/menu.js';
import { workspaceFixture } from '../fixtures/workspace.js';

test('grouping preserves each work item exactly once and command search covers 14 destinations', () => {
  const data = workspaceFixture();
  assert.equal(sections.length, 14);
  assert.equal(new Set(sections.map(slug)).size, 14);
  for (const group of ['None', 'Status', 'Priority', 'Assignee', 'Project']) {
    assert.deepEqual(groupedWork(data.items, group, data.projects).map(row => row.id).sort(), data.items.map(item => item.id).sort());
  }
  assert.equal(searchCommands(data, sections, 'AI lab').length, 0);
  assert.ok(searchCommands(data, sections, 'Create page').some(row => row.action === 'create'));
  assert.ok(searchCommands(data, sections, data.pages[0].title).some(row => row.action === 'page'));
});

test('drag targets follow horizontal scrolling and exclude gutters and outside releases', () => {
  const lane = (x, y, offset = 0) => dropLane(x, y, offset, 360, 480, 4);
  assert.equal(lane(12, 10), 0);
  assert.equal(lane(laneWidth + 3, 10), -1);
  assert.equal(lane(laneStep + 10, 50), 1);
  assert.equal(lane(16, 40, 2 * laneStep), 2);
  assert.equal(lane(300, 40, 2 * laneStep), 3);
  for (const [x, y] of [[-1, 40], [360, 40], [10, -1], [5, 480]]) assert.equal(lane(x, y), -1);
});

test('same-name project IDs stay separate and avatars use member order without retaining sets', () => {
  const data = workspaceFixture();
  data.projects[1].name = data.projects[0].name;
  data.members = ['A', 'B', 'C', 'D'].map(avatar => ({ name: 'Alex', avatar }));
  const { tasks, campaigns } = summarize(data, '2026-12-31');
  const rows = groupedWork(tasks, 'Project', data.projects);
  assert.equal(rows.filter(row => row.heading).length, 2);
  assert.deepEqual(campaigns[0].avatars, ['A', 'B', 'C']);
  assert.equal(Object.hasOwn(campaigns[0], 'owners'), false);
  assert.equal(tasks[0].deadline, 'Tomorrow');
  assert.equal(summarize(data, '2027-01-01').tasks[0].deadline, 'Today');
});

test('bounded previews stop after enough matches', () => {
  let visits = 0;
  const result = firstMatching([0, 1, 2, 3, 4], 2, n => { visits++; return n > 0; });
  assert.deepEqual(result, [1, 2]);
  assert.equal(visits, 3);
});
