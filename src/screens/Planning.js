import { useEffect, useState } from 'react';
import { Share, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useWorkspace } from '../Workspace';
import { useToday } from '../hooks';
import { edit, go, openItem } from '../navigation';
import { dateKey, planningLinks, planningScope } from '../model';
import { cycleCountdown, eventsOnDay, planningDateLabel, planningEvents, validDate } from '../planningDates';
import { ui as s } from '../styles/ui';
import { colors } from '../styles/theme';
import Panel from '../components/Panel';
import CalendarPanel from '../components/CalendarPanel';
import PlanningTimeline from '../components/PlanningTimeline';
import StatsRow from '../components/StatsRow';
import TaskRow from '../components/TaskRow';
import { Button, Choices, Field, Progress, Tile, Toggle } from '../components/Controls';

export function Plan({ title }) {
  const { data } = useWorkspace();
  const today = useToday();
  const kind = title.toLowerCase();
  const singular = kind.slice(0, -1);
  const linked = Object.values(planningLinks).includes(kind);
  const [milestoneFilter, setMilestoneFilter] = useState('Active');
  const [releaseView, setReleaseView] = useState('List');
  const rows = data[kind].filter(row => kind !== 'milestones' || (milestoneFilter === 'Completed' ? row.progress === 100 : row.progress !== 100));
  if (kind === 'milestones' && milestoneFilter === 'Completed') rows.sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));
  return <>
    <View style={s.between}>
      <Text style={s.title}>{title}</Text>
      <Button onPress={() => edit(kind)}>＋ New {singular}</Button>
    </View>
    {kind === 'milestones' && <Choices label="Milestones" options={['Active', 'Completed']} value={milestoneFilter} onChange={setMilestoneFilter} />}
    {kind === 'releases' && <Choices label="Release view" options={['List', 'Timeline']} value={releaseView} onChange={setReleaseView} />}
    {kind === 'releases' && releaseView === 'Timeline' ? <PlanningTimeline data={data} resources={['releases']} /> : <>
    {!rows.length && <Text style={s.muted}>No {kind === 'milestones' ? milestoneFilter.toLowerCase() + ' ' : ''}{kind} yet.</Text>}
    {rows.map(row => {
      const scope = linked ? planningScope(data, kind, row.id) : null;
      return <Panel key={row.id} title={row.name || row.title}
      subtitle={[row.status, row.project, kind === 'initiatives' ? '' : planningDateLabel(kind, row), row.lead || row.owner].filter(Boolean).join(' · ')}
      actionLabel="Edit" onAction={() => edit(kind, { id: row.id })}>
      <View style={s.space}>
        {kind === 'cycles' && <Text style={s.label}>{cycleCountdown(row, today)}</Text>}
        {kind === 'milestones' && row.progress === 100 && <Text style={s.muted}>
          {row.completedAt ? 'Completed ' + new Date(row.completedAt).toLocaleDateString() : 'Completed · completion date was not recorded'}
        </Text>}
        <Progress value={scope ? scope.progress : row.progress} color={row.color} />
        {scope ? <>
          <Text style={s.muted}>{scope.completed} of {scope.total} linked items completed</Text>
          {!scope.total && <Text style={s.muted}>Assign this {singular} when editing a work item to start tracking progress.</Text>}
          {scope.items.map(item => <Tile key={item.id} title={item.title} note={item.id + ' · ' + item.status}
            onPress={() => openItem(item.id)} />)}
        </> : <>
          {!!row.total && <Text style={s.muted}>{row.completed} of {row.total} completed</Text>}
          {!!row.items && <Text style={s.muted}>{row.items} work items</Text>}
        </>}
        {!!row.projects && <Text style={s.muted}>{row.projects} projects</Text>}
      </View>
    </Panel>; })}</>}
  </>;
}

export function Calendar() {
  const { data, summary } = useWorkspace();
  const { day } = useLocalSearchParams();
  const [selected, select] = useState(validDate(String(day)) ? String(day) : dateKey(new Date()));
  const tasks = summary.tasks.filter(t => t.due === selected);
  const events = planningEvents(data);
  const scheduled = eventsOnDay(events, selected);
  return <>
    <CalendarPanel items={summary.tasks} events={events} initialDay={selected} onSelect={select} />
    <Text style={s.muted}>Dots mark item deadlines, cycles, milestones and releases. Cycles appear on every day in their date range.</Text>
    <View style={s.between}>
      <Text style={s.heading}>{selected}</Text>
      <Button onPress={() => edit('items', { day: selected })}>＋ Add item</Button>
    </View>
    {!tasks.length && !scheduled.length && <Text style={s.muted}>No scheduled work for this day.</Text>}
    {tasks.map(t => <TaskRow key={t.id} task={t} onOpen={() => openItem(t.id)} />)}
    {scheduled.map(event => <Tile key={event.id} title={event.title}
      note={event.resource.slice(0, -1) + ' · ' + event.start + (event.end !== event.start ? ' to ' + event.end : '')}
      onPress={() => edit(event.resource, { id: event.recordId })} />)}
  </>;
}

export function Roadmap() {
  const { data } = useWorkspace();
  return <>
    <Panel title="Planning timeline"><PlanningTimeline data={data} resources={['modules', 'milestones', 'releases']} /></Panel>
    {['Milestones', 'Releases', 'Modules'].map(name => <Panel key={name} title={name}
      actionLabel="View all →" onAction={() => go(name)}>
      <View style={s.space}>{data[name.toLowerCase()].map(r =>
        <Tile key={r.id} title={r.title || r.name} note={planningDateLabel(name.toLowerCase(), r)}>
          <Progress value={name === 'Milestones' ? r.progress : planningScope(data, name.toLowerCase(), r.id).progress} color={r.color} />
        </Tile>)}</View>
    </Panel>)}
  </>;
}

export function Pages({ publishing = false }) {
  const { data, save } = useWorkspace();
  return <>
    <View style={s.between}>
      <Text style={s.title}>{publishing ? 'Publishing' : 'Pages & wiki'}</Text>
      <Button onPress={() => edit('pages')}>＋ New page</Button>
    </View>
    {publishing && <Text style={s.muted}>Local preview only. Pages stay on this device.</Text>}
    {data.pages.map(p => <Panel key={p.id} title={p.icon + ' ' + p.title} subtitle={[p.category, p.author, p.updated].join(' · ')}
      actionLabel="Edit" onAction={() => edit('pages', { id: p.id })}>
      <Text style={s.body} numberOfLines={publishing ? undefined : 4}>{p.preview}</Text>
      {publishing && <Toggle label="Published" value={p.published} onChange={published => save('pages', { published }, p.id)} />}
    </Panel>)}
  </>;
}

export function Analytics() {
  const { summary } = useWorkspace();
  return <>
    <StatsRow remaining={summary.remaining} completed={summary.completed} />
    <Panel title="Campaign progress">
      <View style={s.space}>{summary.campaigns.map(p => <Tile key={p.id} title={p.name} note={p.completed}>
        <Progress value={p.progress} color={p.color} />
      </Tile>)}</View>
    </Panel>
    <Button onPress={() => Share.share({ message: ['Project,Completed,Total',
      ...summary.campaigns.map(p => [p.key, p.done, p.quests].join(','))].join('\n') })}>Share CSV summary</Button>
  </>;
}

function duration(seconds) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(v => String(v).padStart(2, '0')).join(':');
}

export function TimeTracking() {
  const { data: { items, logs, timer }, save } = useWorkspace();
  const [item, select] = useState(timer?.item || items[0]?.id);
  const [minutes, setMinutes] = useState('');
  const [now, tick] = useState(() => Date.now());
  useEffect(() => {
    if (!timer) return;
    const interval = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [timer]);
  async function log(fromTimer) {
    const seconds = fromTimer ? Math.max(1, Math.floor((Date.now() - timer.start) / 1000)) : Number(minutes) * 60;
    if (await save('logs', { item: fromTimer ? timer.item : item, seconds, fromTimer, date: new Date().toLocaleString() })) setMinutes('');
  }
  return <>
    {timer ? <>
      <Text style={s.title}>{timer.item} · {duration(Math.max(0, Math.floor((now - timer.start) / 1000)))}</Text>
      <Button onPress={() => log(true)}>■ Stop and log time</Button>
    </> : <>
      <Choices label="Work item" value={item} options={items.map(i => i.id)} onChange={select} />
      <Text style={s.body}>{items.find(i => i.id === item)?.title}</Text>
      <Button disabled={!item} onPress={() => save('timer', { item, start: Date.now() })}>▶ Start timer</Button>
      <Field label="Or log minutes manually" value={minutes} onChange={setMinutes} keyboardType="number-pad" />
      <Button color={colors.cream} disabled={!item || !/^[1-9]\d{0,4}$/.test(minutes)} onPress={() => log(false)}>Log time</Button>
    </>}
    <Text style={s.heading}>Worklog</Text>
    {!logs.length && <Text style={s.muted}>No time logged yet.</Text>}
    {logs.map(row => <Tile key={row.id} title={row.item + ' · ' + duration(row.seconds)} note={row.date} onPress={() => openItem(row.item)} />)}
  </>;
}
