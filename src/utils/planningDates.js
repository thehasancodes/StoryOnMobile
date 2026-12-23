const DAY = 86400000;
export const datedResources = ['cycles', 'modules', 'releases', 'milestones'];
export const rangeResources = ['cycles', 'modules'];

export function validDate(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// Calendar-day arithmetic is independent of daylight-saving transitions.
export const dayNumber = value => validDate(value) ? Date.parse(value + 'T00:00:00Z') / DAY : NaN;
export const dayString = value => new Date(value * DAY).toISOString().slice(0, 10);

export function planningDateError(resource, row) {
  if (!datedResources.includes(resource)) return '';
  const fields = rangeResources.includes(resource) ? ['startDate', 'endDate'] : ['targetDate'];
  if (fields.some(field => row[field] && !validDate(row[field]))) return 'Enter real dates as YYYY-MM-DD.';
  if (fields.length === 2) {
    if (!!row.startDate !== !!row.endDate) return 'Enter both start and end dates, or leave both empty.';
    if (row.startDate && row.endDate < row.startDate) return 'End date must be on or after the start date.';
  }
  return '';
}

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

export function planningRange(resource, row) {
  if (planningDateError(resource, row)) return null;
  const start = rangeResources.includes(resource) ? row.startDate : row.targetDate;
  const end = rangeResources.includes(resource) ? row.endDate : row.targetDate;
  return validDate(start) && validDate(end) ? { start, end } : null;
}

export function planningDateLabel(resource, row) {
  const range = planningRange(resource, row);
  if (range) return range.start === range.end ? range.start : range.start + ' to ' + range.end;
  const old = row.dates || row.date;
  return old ? 'Confirm dates (previously: ' + old + ')' : 'Unscheduled';
}

export function cycleCountdown(row, today) {
  if (row.status === 'Completed') return 'Completed';
  const range = planningRange('cycles', row);
  if (!range || !validDate(today)) return 'Set dates to see days remaining';
  const untilStart = dayNumber(range.start) - dayNumber(today);
  const untilEnd = dayNumber(range.end) - dayNumber(today);
  const days = n => n + (n === 1 ? ' day' : ' days');
  if (untilStart > 0) return 'Starts in ' + days(untilStart);
  if (untilEnd < 0) return 'Ended ' + days(-untilEnd) + ' ago';
  return untilEnd === 0 ? 'Ends today' : days(untilEnd) + ' remaining';
}

export function planningEvents(data, resources = ['cycles', 'milestones', 'releases']) {
  return resources.flatMap(resource => data[resource].flatMap(row => {
    const range = planningRange(resource, row);
    return range ? [{ id: resource + ':' + row.id, recordId: row.id, resource,
      title: row.name || row.title, ...range }] : [];
  }));
}

export const eventsOnDay = (events, day) => events.filter(event => event.start <= day && event.end >= day);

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
