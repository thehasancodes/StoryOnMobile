import { useState } from 'react';
import { Text, View } from 'react-native';
import { useWorkspace } from '../Workspace';
import { edit } from '../navigation';
import { Button, Choices, Field, Tile, Toggle } from '../components/Controls';
import Panel from '../components/Panel';
import { ui as s } from '../styles/ui';

export function Desk() {
  const { data, save, notify } = useWorkspace();
  const [tab, setTab] = useState('Queue');
  const [filter, setFilter] = useState('All');
  const [requester, setRequester] = useState('');
  const [subject, setSubject] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [hours, setHours] = useState(String(data.settings.slaHours || 24));
  const settings = data.settings;
  const isPortal = tab === 'Requester portal';
  const showRequests = tab === 'Queue' || (isPortal && settings.deskPortal);
  const requesterName = requester.trim().toLowerCase();
  const rows = data.desk.filter(row => {
    if (isPortal) return requesterName && row.requester.toLowerCase() === requesterName;
    return filter === 'All' || row.status === filter;
  });
  async function saveTarget() {
    if (await save('settings', { slaHours: Number(hours) })) {
      notify('SLA target saved. Enforcement requires the backend.');
    }
  }
  async function submit() {
    if (await save('desk', { title: subject.trim(), requester: requester.trim(), priority, status: 'New', preview: true, submittedAt: new Date().toISOString() }, null, 'Preview request saved locally.')) {
      setSubject('');
      setTab('Requester portal');
    }
  }
  return <>
    <Choices options={['Queue', 'Public intake', 'Requester portal', 'SLA settings']} value={tab} onChange={setTab} />
    <Text style={s.muted}>Local service-desk preview. Requester filtering is a demonstration, not identity verification or public access.</Text>
    {tab === 'Queue' && <>
      <Button onPress={() => edit('desk')}>＋ New request</Button>
      <Choices options={['All', 'New', 'In progress', 'Waiting', 'Resolved']} value={filter} onChange={setFilter} />
    </>}
    {tab === 'Public intake' && <>
      {!settings.deskIntake && <Text style={s.muted}>Enable public intake in SLA settings to try the form.</Text>}
      <Field label="Requester name or email (sample)" value={requester} onChange={setRequester} />
      <Field label="Subject" value={subject} onChange={setSubject} />
      <Choices label="Priority" options={['High', 'Medium', 'Low']} value={priority} onChange={setPriority} />
      <Button disabled={!settings.deskIntake || !requester.trim() || !subject.trim()} onPress={submit}>Submit local preview</Button>
    </>}
    {tab === 'Requester portal' && <>
      <Field label="Preview requester" value={requester} onChange={setRequester} />
      {!settings.deskPortal && <Text style={s.muted}>Enable the requester portal in SLA settings to see sample requests.</Text>}
    </>}
    {showRequests && <>
      <Text style={s.heading}>{rows.length} requests</Text>
      {rows.map(row => <Tile key={row.id} title={row.title} note={[row.requester, row.priority, row.status].join(' · ')}
        onPress={tab === 'Queue' ? () => edit('desk', { id: row.id }) : undefined} />)}
    </>}
    {tab === 'SLA settings' && <ServiceSettings settings={settings} hours={hours} onHoursChange={setHours} save={save} onSave={saveTarget} />}
  </>;
}

function ServiceSettings({ settings, hours, onHoursChange, save, onSave }) {
  return <Panel title="Service settings">
    <View style={s.space}>
      <Toggle label="Public intake preview" value={settings.deskIntake} onChange={deskIntake => save('settings', { deskIntake })} />
      <Toggle label="Requester portal preview" value={settings.deskPortal} onChange={deskPortal => save('settings', { deskPortal })} />
      <Toggle label="SLA tracking configuration" value={settings.deskSla} onChange={deskSla => save('settings', { deskSla })} />
      <Field label="Resolution target (hours)" value={hours} onChange={onHoursChange} keyboardType="number-pad" />
      <Button disabled={!/^[1-9]\d{0,3}$/.test(hours)} onPress={onSave}>Save SLA target</Button>
      <Text style={s.muted}>Business calendars, escalation jobs and SLA enforcement will run on the backend.</Text>
    </View>
  </Panel>;
}
