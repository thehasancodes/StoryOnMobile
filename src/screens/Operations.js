import { useState } from 'react';
import { Share, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ui as s } from '../styles/ui';
import { colors } from '../styles/theme';
import { useWorkspace } from '../Workspace';
import { edit, go } from '../navigation';
import { statuses } from '../data';
import Panel from '../components/Panel';
import { Button, Choices, Field, Tile, Toggle } from '../components/Controls';

export function Notifications() {
  const { data: { notifications }, save } = useWorkspace();
  const [filter, select] = useState('All');
  const visible = notifications.filter(n => filter === 'All' || (filter === 'Mentions' ? n.icon === '💬' : !n.read));
  return <>
    <Choices options={['All', 'Unread', 'Mentions']} value={filter} onChange={select} />
    <Button onPress={() => save('notifications', { read: true }, '*')}>Mark all as read</Button>
    {!visible.length && <Text style={s.muted}>You’re all caught up.</Text>}
    {visible.map(n => <Panel key={n.id} title={n.icon + ' ' + n.title} subtitle={n.time}
      actionLabel={n.read ? '' : 'Mark read'} onAction={() => save('notifications', { read: true }, n.id)}>
      <Text style={s.body}>{n.text}</Text>
    </Panel>)}
  </>;
}

export function Audit() {
  const { data } = useWorkspace();
  const [query, setQuery] = useState('');
  const rows = data.audit.filter(a => [a.actor, a.action, a.target].join(' ').toLowerCase().includes(query.toLowerCase()));
  return <>
    <Field label="Search activity" value={query} onChange={setQuery} />
    <Button disabled={!rows.length} onPress={() => Share.share({ message: JSON.stringify(rows, null, 2) })}>Share log</Button>
    {rows.map(a => <Tile key={a.id} title={[a.icon, a.actor, a.action].join(' ')} note={a.target + ' · ' + a.time} />)}
  </>;
}

export function Integrations() {
  const { data } = useWorkspace();
  return <>
    <Text style={s.muted}>Demo connections only. No accounts or credentials are linked.</Text>
    {data.integrations.map(c => <Panel key={c.id} title={c.icon + ' ' + c.name}
      subtitle={c.connected ? 'Connected' : 'Disconnected'} actionLabel="Configure"
      onAction={() => go('Integration settings', { id: c.id })}>
      <Text style={s.body}>{c.description}</Text>
    </Panel>)}
  </>;
}

export function Connection() {
  const { id } = useLocalSearchParams();
  const { data, save } = useWorkspace();
  const current = data.integrations.find(i => i.id === id) || data.integrations[0];
  const [draft, set] = useState({ direction: 'Two-way', issues: true, comments: true, ...current });
  const update = patch => set({ ...draft, ...patch });
  return <>
    <Text style={s.title}>{current.name}</Text>
    <Text style={s.muted}>Local configuration preview. Never enter credentials here.</Text>
    <Toggle label="Connected" value={draft.connected} onChange={connected => update({ connected })} />
    <Field label="Repository or workspace" value={draft.repo} onChange={repo => update({ repo })} />
    <Choices label="Sync direction" options={['Two-way', 'Inbound', 'Outbound']} value={draft.direction}
      onChange={direction => update({ direction })} />
    {['issues', 'comments', 'pull requests', 'status changes'].map(key =>
      <Toggle label={'Sync ' + key} key={key} value={draft[key]} onChange={v => update({ [key]: v })} />)}
    <Button onPress={() => save('integrations', draft, current.id, 'Demo settings saved.')}>Save configuration</Button>
  </>;
}

export function Transfers() {
  const { data } = useWorkspace();
  const [step, setStep] = useState(0);
  const [source, setSource] = useState('');
  const [mapping, setMapping] = useState({ Summary: 'Title', 'Issue type': 'Type', Status: 'State', 'Story points': 'Estimate' });
  const stages = ['Imports & exports', 'Choose source', 'Map fields', 'Review', 'Preview complete'];
  return <>
    <Text style={s.title}>{stages[step]}</Text>
    {step === 0 && <>
      <Button onPress={() => setStep(1)}>＋ Start demo import</Button>
      <Button color={colors.cream} onPress={() => Share.share({ message: JSON.stringify(data.items, null, 2) })}>Share work items as JSON</Button>
      <Button color={colors.cream} onPress={() => go('Analytics')}>CSV project summary →</Button>
    </>}
    {step === 1 && ['Jira', 'Linear', 'Asana', 'CSV'].map(name =>
      <Button key={name} onPress={() => { setSource(name); setStep(2); }}>{name}</Button>)}
    {step === 2 && Object.entries(mapping).map(([key, value]) => <Choices key={key} label={key}
      value={value} options={['Title', 'Type', 'State', 'Estimate', 'Ignore']} onChange={v => setMapping({ ...mapping, [key]: v })} />)}
    {step === 3 && <Panel title={source} subtitle="Sample mapping">
      {Object.entries(mapping).map(([key, value]) => <Text key={key} style={s.body}>{key} → {value}</Text>)}
    </Panel>}
    {step > 0 && <Text style={s.muted}>Import preview only. No external data will be fetched or written.</Text>}
    {(step === 2 || step === 3) && <Button disabled={!Object.values(mapping).includes('Title')}
      onPress={() => setStep(step + 1)}>{step === 2 ? 'Review mapping' : 'Finish preview'}</Button>}
    {step > 0 && <Button color={colors.cream} onPress={() => setStep(step === 4 ? 0 : step - 1)}>{step === 4 ? 'Close' : 'Back'}</Button>}
  </>;
}

// Configuration is saved locally. Execution and permission enforcement belong on the server.
export function Workflows() {
  const { data, save } = useWorkspace();
  return <Panel title="Workflow" subtitle="Local preview of transitions and approval rules">
    <View style={s.space}>
      {statuses.slice(1).map((state, i) => <Tile key={state} title={statuses[i] + ' → ' + state} />)}
      {['Require assignee before starting', 'Require estimate before completion', 'Require approval before Done'].map(rule =>
        <Toggle key={rule} label={rule} value={data.settings[rule]} onChange={v => save('settings', { [rule]: v })} />)}
    </View>
  </Panel>;
}

const definitions = {
  'Custom fields': ['fields', 'property', 'required', 'Required'],
  'Recurring work': ['recurring', 'recurring item', 'active', 'Active'],
  Automations: ['automations', 'rule', 'enabled', 'Enabled'],
  'Roles & permissions': ['roles', 'role'],
};
export function Rules({ title }) {
  const [kind, label, flag, action] = definitions[title];
  const { data, save } = useWorkspace();
  return <>
    <Text style={s.muted}>Demo configuration. Rules and permissions are saved for review only.</Text>
    <Button onPress={() => edit(kind)}>＋ New {label}</Button>
    {data[kind].map(row => <Panel key={row.id} title={row.name || row.title}
      actionLabel="Edit" onAction={() => edit(kind, { id: row.id })}>
      <Text style={s.body}>{[row.type, row.used, row.cadence, row.project, row.next, row.when, row.then, row.access].filter(Boolean).join(' · ')}</Text>
      {!!flag && <Toggle label={action} value={row[flag]} onChange={value => save(kind, { [flag]: value }, row.id)} />}
    </Panel>)}
  </>;
}

export function Desk() {
  const { data } = useWorkspace();
  const [filter, select] = useState('All');
  const queues = ['All', 'New', 'In progress', 'Waiting', 'Resolved'];
  const rows = data.desk.filter(r => filter === 'All' || r.status === filter);
  return <>
    <Button onPress={() => edit('desk')}>＋ New request</Button>
    <Choices options={queues} value={filter} onChange={select} />
    <Text style={s.heading}>{rows.length} service requests</Text>
    {rows.map(r => <Tile key={r.id} title={r.title} note={[r.requester, r.priority, r.status].join(' · ')}
      onPress={() => edit('desk', { id: r.id })} />)}
  </>;
}
