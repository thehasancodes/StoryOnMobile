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

export const eventsOnDay = (events, day) => events.filter(event => event.start <= day && event.end >= day);
