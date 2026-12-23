const columns = ['ID', 'Title', 'Project', 'Status', 'Priority', 'Assignee', 'Labels', 'Points', 'Deadline'];
export function exportRows(data, projectId = '') {
  return data.items.filter(item => !projectId || item.project === projectId).map(item => [item.id, item.title,
    data.projects.find(project => project.id === item.project)?.name || item.project, item.status, item.priority,
    item.assignee, (item.labels || []).join(', '), item.estimate, item.due || '']);
}
const xml = value => String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const csv = value => {
  const text = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
  return '"' + safe.replace(/"/g, '""') + '"';
};

export function exportDocument(data, format, projectId = '') {
  const rows = exportRows(data, projectId);
  if (format === 'JSON') return { extension: 'json', mime: 'application/json', count: rows.length,
    content: JSON.stringify(data.items.filter(item => !projectId || item.project === projectId), null, 2) };
  if (format === 'CSV') return { extension: 'csv', mime: 'text/csv', count: rows.length,
    content: [columns, ...rows].map(row => row.map(csv).join(',')).join('\r\n') };
  if (format !== 'Excel') throw Error('Unsupported export format');
  return { extension: 'xml', mime: 'application/vnd.ms-excel', count: rows.length,
    content: '<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?>' +
      '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
      '<Worksheet ss:Name="Work items"><Table>' + [columns, ...rows].map(row => '<Row>' + row.map(value =>
        '<Cell><Data ss:Type="String">' + xml(value) + '</Data></Cell>').join('') + '</Row>').join('') + '</Table></Worksheet></Workbook>' };
}

export const importSample = [
  { Summary: 'Review landing page', 'Issue type': 'Task', Status: 'Todo', 'Story points': 3, Labels: 'design, web', Project: 'Website', Assignee: 'Mira' },
  { Summary: 'Test mobile release', 'Issue type': 'Bug', Status: 'In Progress', 'Story points': 5, Labels: 'qa, mobile', Project: 'Mobile', Assignee: 'Vax' },
  { Summary: 'Publish release notes', 'Issue type': 'Task', Status: 'Done', 'Story points': 2, Labels: 'docs, web', Project: 'Website', Assignee: 'Mira' },
];

export function reviewImport(mapping, rows = importSample) {
  const mapped = rows.map(row => Object.fromEntries(Object.entries(mapping).filter(([, target]) => target !== 'Ignore').map(([source, target]) => [target, row[source]])));
  const targets = Object.values(mapping).filter(value => value !== 'Ignore');
  const errors = [];
  if (!targets.includes('Title')) errors.push('Map a source field to Title.');
  if (new Set(targets).size !== targets.length) errors.push('Each destination field can be mapped only once.');
  if (mapped.some(row => !String(row.Title || '').trim())) errors.push('Every sample row needs a title.');
  const labels = new Set(mapped.flatMap(row => String(row.Labels || '').split(',').map(label => label.trim()).filter(Boolean)));
  return { mapped, errors, items: mapped.length, projects: new Set(rows.map(row => row.Project)).size,
    members: new Set(rows.map(row => row.Assignee)).size, labels: labels.size };
}
