export function applicableFields(fields, type) {
  return fields.filter(field => !field.used || field.used === 'All work items' || field.used.split(',').map(value => value.trim()).includes(type));
}

export function fieldOptions(field, data) {
  if (field.type === 'Release') return data.releases.map(row => [row.id, row.name]);
  return (Array.isArray(field.options) ? field.options : String(field.options || '').split(',')).map(value => String(value).trim()).filter(Boolean);
}

export function validateCustomValues(fields, type, values, data) {
  for (const field of applicableFields(fields, type)) {
    const value = values?.[field.id];
    const empty = value === undefined || value === null || String(value).trim() === '';
    if (field.required && empty) return field.name + ' is required.';
    if (empty) continue;
    if (field.type === 'Number' && !Number.isFinite(Number(value))) return field.name + ' must be a number.';
    const options = fieldOptions(field, data).map(option => Array.isArray(option) ? option[0] : option);
    if (field.type === 'Release' && !options.includes(value)) return 'Choose a valid ' + field.name + '.';
    if (['Release', 'Dropdown'].includes(field.type) && options.length && !options.includes(value)) return 'Choose a valid ' + field.name + '.';
  }
  return '';
}

export function groupedWork(items, group, projects) {
  if (group === 'None') return items.map(task => ({ id: task.id, task, heading: '' }));
  const buckets = new Map();
  for (const task of items) {
    const label = group === 'Project' ? projects.find(project => project.id === task.project)?.name || 'Unknown project' : task[group.toLowerCase()] || 'Unassigned';
    if (!buckets.has(label)) buckets.set(label, []);
    buckets.get(label).push(task);
  }
  return [...buckets].flatMap(([label, tasks]) => tasks.map((task, index) => ({ id: task.id, task, heading: index === 0 ? label + ' · ' + tasks.length : '' })));
}

export function searchCommands(data, sections, query) {
  const term = query.trim().toLowerCase();
  const commands = [
    ...[['items', 'work item'], ['projects', 'project'], ['pages', 'page'], ['cycles', 'cycle'], ['modules', 'module'], ['milestones', 'milestone'], ['initiatives', 'initiative']]
      .map(([kind, label]) => ({ id: 'new:' + kind, label: 'Create ' + label, action: 'create', target: kind })),
    ...sections.map(name => ({ id: 'nav:' + name, label: 'Open ' + name, action: 'navigate', target: name })),
    ...data.projects.map(project => ({ id: 'project:' + project.id, label: 'Project: ' + project.name, action: 'project', target: project.id })),
    ...data.pages.map(page => ({ id: 'page:' + page.id, label: 'Page: ' + page.title, action: 'page', target: page.id })),
  ];
  return commands.filter(command => command.label.toLowerCase().includes(term));
}

export const laneWidth = 265;
export const laneGap = 12;
export const laneStep = laneWidth + laneGap;

// Only release inside a lane. Dropping outside the board or in a gutter cancels.
export function dropLane(x, y, offset, width, height, count) {
  if (x < 0 || x >= width || y < 0 || y >= height) return -1;
  const left = x + offset;
  const index = Math.floor(left / laneStep);
  return index >= 0 && index < count && left % laneStep < laneWidth ? index : -1;
}
