import { dayNumber, dayString, validDate } from '../../src/utils/planningDates.js';

const timestamp = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
export function reportRangeError(from, to) {
  if (!validDate(from) || !validDate(to) || to < from) return 'Enter a valid date range.';
  if (dayNumber(to) - dayNumber(from) > 365) return 'Choose a range of at most 366 days.';
  return '';
}

export function analytics(data, from, to, projectId = '') {
  if (reportRangeError(from, to)) return null;
  const allEvents = (data.itemEvents || []).filter(event => timestamp(event.at));
  const events = allEvents.filter(event => !projectId || event.projectId === projectId);
  const window = events.filter(event => event.at.slice(0, 10) >= from && event.at.slice(0, 10) <= to);
  const trends = Array.from({ length: dayNumber(to) - dayNumber(from) + 1 }, (_, i) => ({ day: dayString(dayNumber(from) + i), created: 0, completed: 0 }));
  const days = new Map(trends.map(day => [day.day, day]));
  const completions = new Map();
  for (const event of window) {
    const day = days.get(event.at.slice(0, 10));
    if (event.type === 'created') day.created++;
    if (event.to === 'Done' && event.from !== 'Done') { day.completed++; completions.set(event.itemId, event); }
  }
  const cycles = new Map();
  for (const event of completions.values()) {
    const key = event.cycleId || '';
    const cycle = cycles.get(key) || { id: key, name: data.cycles.find(row => row.id === key)?.name || 'No cycle', items: 0, points: 0 };
    cycle.items++; cycle.points += event.estimate || 0; cycles.set(key, cycle);
  }
  const leadTimes = [];
  for (const itemId of completions.keys()) {
    const createdAt = data.items.find(item => item.id === itemId)?.createdAt;
    const firstDone = allEvents.filter(row => row.itemId === itemId && row.to === 'Done' && row.from !== 'Done')
      .sort((a, b) => a.at.localeCompare(b.at))[0];
    if (timestamp(createdAt) && firstDone && (!projectId || firstDone.projectId === projectId) &&
      firstDone.at.slice(0, 10) >= from && firstDone.at.slice(0, 10) <= to && Date.parse(firstDone.at) >= Date.parse(createdAt)) {
      leadTimes.push((Date.parse(firstDone.at) - Date.parse(createdAt)) / 86400000);
    }
  }
  return { trends, velocity: [...cycles.values()], created: window.filter(event => event.type === 'created').length,
    completed: trends.reduce((sum, day) => sum + day.completed, 0), uniqueCompleted: completions.size,
    leadTime: leadTimes.length ? leadTimes.reduce((sum, days) => sum + days, 0) / leadTimes.length : null,
    leadTimeSamples: leadTimes.length };
}

export function weeklyEffort(data) {
  const groups = new Map();
  let undated = 0;
  for (const log of data.logs) {
    if (!timestamp(log.recordedAt)) { undated++; continue; }
    const day = dayNumber(log.recordedAt.slice(0, 10));
    if (!Number.isFinite(day)) { undated++; continue; }
    const week = dayString(day - ((new Date(day * 86400000).getUTCDay() + 6) % 7));
    const item = data.items.find(row => row.id === log.item);
    const projectId = log.projectId || item?.project || '';
    const key = JSON.stringify([week, log.item, projectId]);
    const row = groups.get(key) || { week, itemId: log.item, title: item?.title || log.item, projectId,
      project: data.projects.find(project => project.id === projectId)?.name || 'Unknown project', seconds: 0 };
    row.seconds += Number(log.seconds) || 0; groups.set(key, row);
  }
  const rows = [...groups.values()].sort((a, b) => b.week.localeCompare(a.week) || a.project.localeCompare(b.project));
  return { rows, undated, seconds: rows.reduce((sum, row) => sum + row.seconds, 0) };
}

export function initiativeScope(data, initiative) {
  const ids = new Set(initiative.projectIds || []);
  const projects = data.projects.filter(project => ids.has(project.id));
  const items = data.items.filter(item => ids.has(item.project));
  const completed = items.filter(item => item.status === 'Done').length;
  return { projects, items, completed, total: items.length, progress: items.length ? Math.round(completed * 100 / items.length) : 0 };
}

export function filterAudit(rows, { query = '', category = '', from = '', to = '' } = {}) {
  return rows.filter(row => {
    if (category && (row.category || 'Legacy') !== category) return false;
    if (![row.actor, row.action, row.target].join(' ').toLowerCase().includes(query.trim().toLowerCase())) return false;
    if (!from && !to) return true;
    if (!timestamp(row.at)) return false;
    const day = row.at.slice(0, 10);
    return (!from || day >= from) && (!to || day <= to);
  });
}
