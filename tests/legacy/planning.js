import { validDate, rangeResources, dayNumber, dayString, planningRange } from '../../src/utils/planningDates.js';

function explicitDate(value = '') {
  if (validDate(value)) return value;
  const match = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2}), (\d{4})$/.exec(value);
  if (!match) return '';
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(match[1]) + 1;
  const iso = `${match[3]}-${String(month).padStart(2, '0')}-${match[2].padStart(2, '0')}`;
  return validDate(iso) ? iso : '';
}

export function migratePlanningDates(resource, row) {
  if (!rangeResources.includes(resource)) return { ...row, targetDate: row.targetDate ?? explicitDate(row.date) };
  const match = /^(\d{4}-\d{2}-\d{2})\s+(?:to|[-–—])\s+(\d{4}-\d{2}-\d{2})$/.exec(row.dates || '');
  const dates = match && validDate(match[1]) && validDate(match[2]) && match[1] <= match[2] ? match.slice(1) : ['', ''];
  return { ...row, startDate: row.startDate ?? dates[0], endDate: row.endDate ?? dates[1] };
}

export function planningEvents(data, resources = ['cycles', 'milestones', 'releases']) {
  return resources.flatMap(resource => data[resource].flatMap(row => {
    const range = planningRange(resource, row);
    return range ? [{ id: resource + ':' + row.id, recordId: row.id, resource,
      title: row.name || row.title, ...range }] : [];
  }));
}

export function timelineLayout(records) {
  const dated = records.filter(row => row.range);
  const undated = records.filter(row => !row.range);
  if (!dated.length) return { dated: [], undated, ticks: [], start: '', end: '', width: 320 };
  const first = Math.min(...dated.map(row => dayNumber(row.range.start)));
  const last = Math.max(...dated.map(row => dayNumber(row.range.end)));
  const days = last - first + 1;
  // Bound the canvas even for records spanning years; every row uses the same scale.
  const width = Math.max(320, Math.min(1600, days * 20));
  const scale = width / days;
  const step = Math.max(1, Math.ceil(100 / scale));
  const ticks = [];
  for (let offset = 0; offset < days; offset += step) ticks.push({ date: dayString(first + offset), left: offset * scale });
  return { start: dayString(first), end: dayString(last), width, ticks, undated,
    dated: dated.map(row => ({ ...row, left: (dayNumber(row.range.start) - first) * scale,
      width: Math.max(2, (dayNumber(row.range.end) - dayNumber(row.range.start) + 1) * scale) })) };
}
