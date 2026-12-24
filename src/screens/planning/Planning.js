import { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useWorkspace } from '../../workspace/Workspace';
import { edit, openItem, openPage } from '../../navigation/navigation';
import Markdown from '../../components/editor/Markdown';
import { dateKey } from '../../workspace/model';
import { validDate } from '../../utils/planningDates';
import { ui as s } from '../../styles/ui';
import Panel from '../../components/common/Panel';
import CalendarPanel from '../../components/planning/CalendarPanel';
import CycleSummary from '../../components/planning/CycleSummary';
import PlanningRecord from '../../components/planning/PlanningRecord';
import TaskRow from '../../components/work/TaskRow';
import { Button, Progress, Tile } from '../../components/common/Controls';

export function Plan({ title }) {
  const { data, today } = useWorkspace();
  const kind = title.toLowerCase();
  return <>
    <View style={s.between}><Text style={s.title}>{title}</Text>
      <Button onPress={() => edit(kind)}>+ New {kind.slice(0, -1)}</Button></View>
    {kind === 'cycles' && <CycleSummary cycle={data.cycles.find(c => c.status === 'Current')} items={data.items} />}
    {!data[kind].length && <Text style={s.muted}>No {kind} yet.</Text>}
    {data[kind].map(row => <PlanningRecord key={row.id} kind={kind} row={row} today={today} />)}
  </>;
}

export function Calendar() {
  const { day } = useLocalSearchParams();
  return <CalendarContent key={String(day || '')} day={day} />;
}
function CalendarContent({ day }) {
  const { summary, today = dateKey(new Date()) } = useWorkspace();
  const [initialDay] = useState(() => validDate(String(day)) ? String(day) : today);
  const [selected, select] = useState(initialDay);
  const tasks = summary.tasks.filter(t => t.due === selected);
  const upcoming = useMemo(() => summary.tasks.filter(t => t.due >= today && !t.done)
    .sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5), [summary.tasks, today]);
  return <>
    <CalendarPanel items={summary.tasks} todayKey={today} initialDay={initialDay} onSelect={select} />
    <Text style={s.heading}>{selected}</Text>
    {!tasks.length && <Text style={s.muted}>No work items due on this day.</Text>}
    {tasks.map(t => <TaskRow key={t.id} task={t} onOpen={() => openItem(t.id)} />)}
    <Panel title="Upcoming work" subtitle="Next five open deadlines">
      <View style={s.space}>
        {!upcoming.length && <Text style={s.muted}>No upcoming deadlines.</Text>}
        {upcoming.map(t => <Tile key={t.id} title={t.title} note={t.id + ' · ' + t.due} onPress={() => openItem(t.id)} />)}
      </View>
    </Panel>
  </>;
}

export function Pages() {
  const { data, refreshing, refresh } = useWorkspace();
  return <FlatList data={data.pages} keyExtractor={page => page.id} contentContainerStyle={s.content}
    refreshing={refreshing} onRefresh={() => refresh('Pages')} initialNumToRender={4}
    ListHeaderComponent={<View style={s.between}><Text style={s.title}>Pages & wiki</Text>
      <Button onPress={() => edit('pages')}>+ New page</Button></View>}
    ListEmptyComponent={<Text style={s.muted}>No pages yet. Write your first page.</Text>}
    renderItem={({ item: p }) => <Panel title={p.title} subtitle={[p.category, p.author, p.updated].filter(Boolean).join(' - ')}
      actionLabel="Edit" onAction={() => edit('pages', { id: p.id })}>
      <Markdown text={p.preview || ''} />
      <Button onPress={() => openPage(p.id)}>Read page</Button>
    </Panel>} />;
}

export function Analytics() {
  const { data } = useWorkspace();
  if (!data.analytics) return <Text style={s.muted}>Workspace metrics unavailable.</Text>;
  return <>
    <Text style={s.title}>Analytics</Text>
    <Tile title="Created work" note={String(data.analytics.created)} />
    <Tile title="Completed" note={String(data.analytics.completed)} />
    <Tile title="Active work" note={String(data.analytics.active)} />
    <Tile title="Estimated points" note={String(data.analytics.points)} />
    <Tile title="Average lead time" note={data.analytics.average_lead_days.toFixed(1) + ' days'} />
    <Text style={s.heading}>Progress by project</Text>
    {!data.analytics.projects.length && <Text style={s.muted}>Create a project and work items to see analytics.</Text>}
    {data.analytics.projects.map(project => <Panel key={project.id} title={project.name}>
      <Text style={s.muted}>{project.completed} completed / {project.created} created</Text>
      <Progress value={project.progress} />
    </Panel>)}
  </>;
}
