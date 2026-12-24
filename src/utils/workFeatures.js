export function groupedWork(items, group, projects) {
  if (group === 'None') return items.map(task => ({ id: task.id, task, heading: '' }));
  const buckets = new Map();
  let projectNames;
  for (const task of items) {
    const key = group === 'Project' ? task.project : task[group.toLowerCase()] || 'Unassigned';
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(task);
  }
  return [...buckets].flatMap(([key, tasks]) => {
    let label = key;
    if (group === 'Project') {
      if (!Object.hasOwn(tasks[0], 'projectName')) projectNames ??= new Map(projects.map(p => [p.id, p.name]));
      label = tasks[0].projectName || projectNames?.get(key) || 'Unknown project';
    }
    return tasks.map((task, index) => ({ id: task.id, task, heading: index === 0 ? label + ' · ' + tasks.length : '' }));
  });
}

const quickLinks = ['Projects', 'Work items', 'Board', 'Team'];

export function searchCommands(data, sections, query) {
  const term = query.trim().toLowerCase();
  const links = name => ({ id: 'nav:' + name, label: 'Open ' + name, action: 'navigate', target: name });
  const commands = [
    { id: 'new:items', label: 'Create work item', action: 'create', target: 'items' },
    ...quickLinks.filter(name => sections.includes(name)).map(links),
    ...[['projects', 'project'], ['pages', 'page'], ['cycles', 'cycle'], ['modules', 'module'], ['milestones', 'milestone'], ['initiatives', 'initiative']]
      .map(([kind, label]) => ({ id: 'new:' + kind, label: 'Create ' + label, action: 'create', target: kind })),
    ...sections.filter(name => !quickLinks.includes(name)).map(links),
    ...data.projects.map(project => ({ id: 'project:' + project.id, label: 'Project: ' + project.name, action: 'project', target: project.id })),
    ...data.pages.map(page => ({ id: 'page:' + page.id, label: 'Page: ' + page.title, action: 'page', target: page.id })),
  ];
  if (!term) return commands;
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
