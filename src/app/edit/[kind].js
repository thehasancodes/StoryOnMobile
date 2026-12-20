import { useState } from 'react';
import { Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Screen from '../../components/Screen';
import { Button, Choices, Field } from '../../components/Controls';
import { useWorkspace } from '../../Workspace';
import { statuses } from '../../data';
import { back } from '../../navigation';
import { dateKey, planningLinks, transition } from '../../model';
import { datedResources, planningDateError } from '../../planningDates';
import { ui as s } from '../../styles/ui';
import { colors } from '../../styles/theme';

// New and edit share input definitions. Only fields listed here can be edited.
const forms = {
  projects: ['project', { name: 'Project name', key: 'Project key', description: 'Description' }],
  items: ['work item', { title: 'Title', description: 'Description', project: 'Project', type: 'Type', status: 'Status',
    priority: 'Priority', assignee: 'Assignee', labels: 'Labels, comma separated', estimate: 'Points', due: 'Deadline (YYYY-MM-DD)',
    cycleId: 'Cycle', moduleId: 'Module', releaseId: 'Release' }],
  pages: ['page', { title: 'Page title', category: 'Category', preview: 'Page content · Markdown' }],
  cycles: ['cycle', { name: 'Cycle name', startDate: 'Start date (YYYY-MM-DD)', endDate: 'End date (YYYY-MM-DD)', status: 'Status' }],
  modules: ['module', { name: 'Module name', project: 'Project', lead: 'Lead', startDate: 'Start date (YYYY-MM-DD)', endDate: 'End date (YYYY-MM-DD)' }],
  releases: ['release', { name: 'Release name', targetDate: 'Target date (YYYY-MM-DD)' }],
  milestones: ['milestone', { title: 'Milestone', project: 'Project', targetDate: 'Target date (YYYY-MM-DD)', progress: 'Progress (%)' }],
  initiatives: ['initiative', { name: 'Initiative', owner: 'Owner', progress: 'Progress (%)' }],
  roles: ['role', { name: 'Role name', access: 'Access summary' }],
  fields: ['property', { name: 'Property name', type: 'Type', used: 'Applies to' }],
  recurring: ['recurring item', { title: 'Title', cadence: 'Schedule', project: 'Project', next: 'Next date' }],
  automations: ['rule', { name: 'Rule name', when: 'When', then: 'Action' }],
  desk: ['request', { title: 'Subject', requester: 'Requester', priority: 'Priority', status: 'Queue' }],
  teamspaces: ['teamspace', { name: 'Teamspace name' }],
};

export default function Editor() {
  const params = useLocalSearchParams();
  const kind = String(params.kind);
  const { data, save } = useWorkspace();
  const allowed = Object.hasOwn(forms, kind);
  const record = allowed && data[kind].find(r => r.id === params.id);
  const projects = data.projects.filter(p => !p.archived || p.id === record?.project);
  const people = ['Guildmaster', ...data.members.map(m => m.name)];
  const options = {
    ...Object.fromEntries(Object.entries(planningLinks).map(([field, collection]) =>
      [field, [['', 'Unassigned'], ...data[collection].map(row => [row.id, row.name])]])),
    project: projects.map(p => [kind === 'items' ? p.id : p.name, p.name]),
    assignee: people, lead: people, owner: people, priority: ['High', 'Medium', 'Low'],
    type: kind === 'fields' ? ['Text', 'Dropdown', 'Number', 'Release'] : ['Task', 'Bug', 'Story'],
    category: ['Wiki', 'Project page', 'Team notes'],
    status: kind === 'desk' ? ['New', 'In progress', 'Waiting', 'Resolved'] :
      kind === 'cycles' ? ['Upcoming', 'Current', 'Completed'] : statuses,
  };
  const [form, setForm] = useState(() => {
    if (record) return { ...record, ...(record.labels && { labels: record.labels.join(', ') }) };
    const defaults = {
      items: { type: 'Task', assignee: 'Guildmaster', status: statuses.includes(String(params.status)) ? params.status : 'Todo',
        priority: 'Medium', estimate: 3, due: params.day || '', project: projects.find(p => p.id === params.project)?.id || projects[0]?.id,
        subtasks: [], comments: [], relations: [], files: [], cycleId: '', moduleId: '', releaseId: '' },
      projects: { color: 'mint', icon: '✨', name: params.template || '' },
      pages: { icon: '📝', category: 'Wiki', author: 'Guildmaster' },
      desk: { status: 'New', priority: 'Medium' }, cycles: { status: 'Upcoming', progress: 0 },
      modules: { progress: 0 }, releases: { progress: 0 },
      fields: { type: 'Text', used: 'All work items' },
    };
    return { ...defaults[kind] };
  });
  const [error, setError] = useState('');
  if (!allowed || (params.id && !record)) return <Screen title="Editor"><Text style={s.error}>Record unavailable.</Text></Screen>;
  const [name, fields] = forms[kind];

  async function submit() {
    // Existing records send just editable fields, preserving comments and files added elsewhere.
    const values = record ? Object.fromEntries(Object.keys(fields).map(key => [key, form[key]])) : { ...form };
    for (const [key, label] of Object.entries(fields)) {
      if (typeof values[key] === 'string') values[key] = values[key].trim();
      if (['estimate', 'progress'].includes(key)) {
        const n = Number(values[key] || 0);
        if (!Number.isFinite(n) || n < 0 || (key === 'progress' && n > 100)) return setError('Invalid ' + label);
        values[key] = n;
      } else if (!values[key] && !['description', 'preview', 'labels', 'due', 'startDate', 'endDate', 'targetDate', ...Object.keys(planningLinks)].includes(key)) return setError(label + ' is required.');
    }
    const dateError = planningDateError(kind, values);
    if (dateError) return setError(dateError);
    if (kind === 'items') {
      if (values.due && (!/^\d{4}-\d{2}-\d{2}$/.test(values.due) ||
        dateKey(new Date(values.due + 'T12:00:00')) !== values.due)) return setError('Enter a real date as YYYY-MM-DD.');
      values.labels = (values.labels || '').split(',').map(v => v.trim()).filter(Boolean);
      if (record && record.status !== values.status) Object.assign(values, transition(record, values.status));
    }
    if (kind === 'projects') {
      values.key = values.key.toUpperCase();
      if (!/^[A-Z0-9]{1,10}$/.test(values.key) || data.projects.some(p => p.id !== record?.id && p.key === values.key))
        return setError('Choose a unique key with 1–10 letters or digits.');
    }
    if (kind === 'pages') values.updated = new Date().toLocaleDateString();
    if (await save(kind, values, record?.id, 'Saved on this device.')) back();
  }

  return <Screen title={(record ? 'Edit ' : 'New ') + name}>
    {Object.values(planningLinks).includes(kind) && <Text style={s.muted}>Progress is calculated from linked work items.</Text>}
    {datedResources.includes(kind) && <>
      <Text style={s.muted}>Leave dates empty to keep this record unscheduled.</Text>
      {!!(record?.dates || record?.date) && <Text style={s.muted}>Previous date text: {record.dates || record.date}</Text>}
    </>}
    {Object.entries(fields).map(([key, label]) => {
      const change = v => setForm(current => ({ ...current, [key]: v }));
      return options[key] ? <Choices key={key} label={label} options={options[key]} value={form[key]} onChange={change} /> :
        <Field key={key} label={label} value={String(form[key] ?? '')} onChange={change}
          multiline={['description', 'preview'].includes(key)} keyboardType={['estimate', 'progress'].includes(key) ? 'numeric' : 'default'} />;
    })}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <Button onPress={submit}>Save {name}</Button>
    <Button onPress={back} color={colors.cream}>Cancel</Button>
  </Screen>;
}
