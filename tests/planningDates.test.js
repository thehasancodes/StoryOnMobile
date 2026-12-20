import test from 'node:test';
import assert from 'node:assert/strict';
import { demoWorkspace } from '../src/data.js';
import { applyChange } from '../src/model.js';
import { createWorkspaceStorage, migrateWorkspace } from '../src/services/workspaceStorage.js';
import { cycleCountdown, dayNumber, eventsOnDay, migratePlanningDates, planningDateError,
  planningDateLabel, planningEvents, planningRange, timelineLayout, validDate } from '../src/planningDates.js';

test('date validation rejects impossible dates and reversed or incomplete ranges', () => {
  for (const date of ['2027-02-29', '2026-04-31', '2026-13-01', '12/20/2026', '2026-1-02', '']) assert.equal(validDate(date), false);
  assert.equal(validDate('2028-02-29'), true);
  assert.ok(planningDateError('cycles', { startDate: '2026-12-31', endDate: '2026-12-30' }));
  assert.ok(planningDateError('modules', { startDate: '2026-12-31' }));
  assert.equal(planningDateError('cycles', {}), '');
  assert.equal(planningDateError('cycles', { startDate: '2026-12-31', endDate: '2026-12-31' }), '');
  assert.equal(dayNumber('2027-03-15') - dayNumber('2027-03-13'), 2);
  assert.throws(() => applyChange(demoWorkspace(), { resource: 'cycles', id: '1', values: { endDate: '2026-02-30' } }));
});

test('legacy dates require explicit years; original text and confirmed fields survive', () => {
  const old = { id: '1', dates: 'Dec 30 – Jan 10', name: 'Winter' };
  const migrated = migratePlanningDates('cycles', old);
  assert.deepEqual(migrated, { ...old, startDate: '', endDate: '' });
  assert.equal(planningRange('cycles', migrated), null);
  assert.match(planningDateLabel('cycles', migrated), /Dec 30/);
  assert.equal(migratePlanningDates('releases', { date: 'Jan 14, 2027' }).targetDate, '2027-01-14');
  assert.equal(migratePlanningDates('milestones', { date: 'Jan 14' }).targetDate, '');
  assert.equal(migratePlanningDates('milestones', { date: 'Feb 30, 2027' }).targetDate, '');
  assert.deepEqual(planningRange('modules', migratePlanningDates('modules', { dates: '2026-12-30 to 2027-01-10' })),
    { start: '2026-12-30', end: '2027-01-10' });
  assert.equal(migratePlanningDates('releases', { date: 'Jan 14, 2027', targetDate: '2027-02-01' }).targetDate, '2027-02-01');
});

test('cycle countdown handles start, end, overdue, completed and year boundaries', () => {
  const cycle = { startDate: '2026-12-31', endDate: '2027-01-02', status: 'Current' };
  assert.equal(cycleCountdown(cycle, '2026-12-30'), 'Starts in 1 day');
  assert.equal(cycleCountdown(cycle, '2026-12-31'), '2 days remaining');
  assert.equal(cycleCountdown(cycle, '2027-01-01'), '1 day remaining');
  assert.equal(cycleCountdown(cycle, '2027-01-02'), 'Ends today');
  assert.equal(cycleCountdown(cycle, '2027-01-03'), 'Ended 1 day ago');
  assert.equal(cycleCountdown({ ...cycle, status: 'Completed' }, '2027-01-03'), 'Completed');
  assert.match(cycleCountdown({}, '2026-12-30'), /Set dates/);
});

test('calendar includes cycle boundary days and same-day milestone/release without ID collisions', () => {
  const data = { cycles: [{ id: '1', name: 'Cycle', startDate: '2026-12-31', endDate: '2027-01-02' }],
    milestones: [{ id: '1', title: 'Milestone', targetDate: '2027-01-02' }, { id: '2', title: 'Unconfirmed', date: 'Jan 2' }],
    releases: [{ id: '1', name: 'Release', targetDate: '2027-01-02' }] };
  const events = planningEvents(data);
  assert.equal(events.length, 3);
  assert.equal(new Set(events.map(event => event.id)).size, 3);
  assert.equal(eventsOnDay(events, '2026-12-30').length, 0);
  assert.equal(eventsOnDay(events, '2026-12-31').length, 1);
  assert.equal(eventsOnDay(events, '2027-01-01').length, 1);
  assert.equal(eventsOnDay(events, '2027-01-02').length, 3);
  assert.equal(eventsOnDay(events, '2027-01-03').length, 0);
});

test('timeline shares one axis and retains undated records with bounded long-range layout', () => {
  const result = timelineLayout([
    { id: 'range', range: { start: '2026-12-31', end: '2027-01-02' } },
    { id: 'point', range: { start: '2027-01-02', end: '2027-01-02' } },
    { id: 'undated', range: null },
  ]);
  assert.equal(result.start, '2026-12-31');
  assert.equal(result.end, '2027-01-02');
  assert.equal(result.dated[0].left, 0);
  assert.equal(result.dated[0].width, result.width);
  assert.ok(Math.abs(result.dated[1].left - result.width * 2 / 3) < 0.001);
  assert.equal(result.undated[0].id, 'undated');
  assert.deepEqual(timelineLayout([]).dated, []);
  const long = timelineLayout([{ range: { start: '2020-01-01', end: '2030-01-01' } }]);
  assert.ok(long.width <= 1600);
  assert.ok(long.ticks.length <= 17);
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

test('v2 migration backs up the exact snapshot, retains links and retries failed writes safely', async () => {
  const original = { ...demoWorkspace(), schemaVersion: 2 };
  original.cycles = [{ id: 'old', dates: 'Dec 30 – Jan 10', name: 'Old cycle' }];
  original.items[0].cycleId = 'old';
  const key = 'guildboard:demo:v1';
  const backup = 'guildboard:demo:before-dates-v3';
  const raw = JSON.stringify(original);
  const entries = new Map([[key, raw]]);
  let fail = true;
  const service = createWorkspaceStorage({
    async getItem(name) { return entries.get(name) ?? null; },
    async setItem(name, value) { if (fail && name === key) throw Error('Full'); entries.set(name, value); },
  }, demoWorkspace);
  await assert.rejects(service.loadWorkspace(), /Full/);
  assert.equal(entries.get(key), raw);
  assert.equal(entries.get(backup), raw);
  fail = false;
  const migrated = await service.loadWorkspace();
  assert.equal(migrated.schemaVersion, 3);
  assert.equal(migrated.items[0].cycleId, 'old');
  assert.equal(migrated.cycles[0].dates, original.cycles[0].dates);
  assert.equal(migrated.cycles[0].startDate, '');
  assert.equal(migrateWorkspace(migrated), migrated);
  assert.deepEqual(await service.loadWorkspace(), migrated);
  assert.equal(entries.get(backup), raw);
});
