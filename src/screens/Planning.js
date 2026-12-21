import { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useWorkspace } from '../Workspace';
import { useToday } from '../hooks';
import { edit, openItem, openPage } from '../navigation';
import Markdown from '../components/Markdown';
import { dateKey } from '../model';
import { validDate } from '../planningDates';
import { ui as s } from '../styles/ui';
import Panel from '../components/Panel';
import CalendarPanel from '../components/CalendarPanel';
import PlanningRecord from '../components/PlanningRecord';
import TaskRow from '../components/TaskRow';
import { Button, Progress, Tile } from '../components/Controls';

export function Plan({ title }) {
  const { data } = useWorkspace();
  const today = useToday();
  const kind = title.toLowerCase();
  return <>
    <View style={s.between}><Text style={s.title}>{title}</Text>
      <Button onPress={() => edit(kind)}>+ New {kind.slice(0, -1)}</Button></View>
    {!data[kind].length && <Text style={s.muted}>No {kind} yet.</Text>}
    {data[kind].map(row => <PlanningRecord key={row.id} data={data} kind={kind} row={row} today={today} />)}
  </>;
}

export function Calendar() {
  const { day } = useLocalSearchParams();
  return <CalendarContent key={String(day || '')} day={day} />;
}
function CalendarContent({ day }) {
  const { summary } = useWorkspace();
  const [selected, select] = useState(validDate(String(day)) ? String(day) : dateKey(new Date()));
  const tasks = summary.tasks.filter(t => t.due === selected);
  return <>
    <CalendarPanel items={summary.tasks} initialDay={selected} onSelect={select} />
    <Text style={s.heading}>{selected}</Text>
    {!tasks.length && <Text style={s.muted}>No work items due on this day.</Text>}
    {tasks.map(t => <TaskRow key={t.id} task={t} onOpen={() => openItem(t.id)} />)}
  </>;
}

export function Pages() {
  const { data } = useWorkspace();
  return <>
    <View style={s.between}><Text style={s.title}>Pages & wiki</Text>
      <Button onPress={() => edit('pages')}>+ New page</Button></View>
    {!data.pages.length && <Text style={s.muted}>No pages yet. Write your first page.</Text>}
    {data.pages.map(p => <Panel key={p.id} title={p.title} subtitle={[p.category, p.author, p.updated].filter(Boolean).join(' - ')}
      actionLabel="Edit" onAction={() => edit('pages', { id: p.id })}>
      <Markdown text={p.preview || ''} />
      <Button onPress={() => openPage(p.id)}>Read page</Button>
    </Panel>)}
  </>;
}

export function Analytics() {
  const { data, summary } = useWorkspace();
  if (data.analytics) return <>
    <Text style={s.title}>Analytics</Text>
    <Tile title="Created work" note={String(data.analytics.created)} />
    <Tile title="Completed" note={String(data.analytics.completed)} />
    <Tile title="Active work" note={String(data.analytics.active)} />
    <Tile title="Estimated points" note={String(data.analytics.points)} />
    <Tile title="Average lead time" note={data.analytics.average_lead_days + ' days'} />
    {data.analytics.projects.map(project => <Panel key={project.id} title={project.name}>
      <Text style={s.muted}>{project.completed} completed / {project.created} created</Text>
      <Progress value={project.progress} />
    </Panel>)}
  </>;
  const completed = data.items.filter(item => item.status === 'Done' && item.createdAt && item.updatedAt);
  const lead = completed.length ? completed.reduce((total, item) => total + Math.max(0,
    (Date.parse(item.updatedAt) - Date.parse(item.createdAt)) / 86400000), 0) / completed.length : null;
  return <>
    <Text style={s.title}>Analytics</Text>
    <Tile title="Created work" note={String(data.items.length)} />
    <Tile title="Completed" note={summary.completed + ' - ' + summary.remaining + ' still active'} />
    <Tile title="Estimated points" note={String(data.items.reduce((total, item) => total + (Number(item.estimate) || 0), 0))} />
    <Tile title="Average lead time" note={lead === null ? 'No recorded completion dates yet' : lead.toFixed(1) + ' days - created to last update'} />
    <Panel title="Progress by project"><View style={s.space}>
      {!summary.campaigns.length && <Text style={s.muted}>Create a project and work items to see analytics.</Text>}
      {summary.campaigns.map(p => <Tile key={p.id} title={p.name} note={p.completed}><Progress value={p.progress} color={p.color} /></Tile>)}
    </View></Panel>
  </>;
}
