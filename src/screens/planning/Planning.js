import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useWorkspace } from '../../workspace/Workspace';
import { edit, openItem, openPage } from '../../navigation/navigation';
import NeoBox from '../../components/common/NeoBox';
import Markdown from '../../components/editor/Markdown';
import { colors, fonts } from '../../styles/theme';
import { dateKey, firstMatching } from '../../workspace/model';
import { validDate } from '../../utils/planningDates';
import { ui as s } from '../../styles/ui';
import Panel from '../../components/common/Panel';
import CalendarPanel from '../../components/planning/CalendarPanel';
import CycleSummary from '../../components/planning/CycleSummary';
import PlanningRecord from '../../components/planning/PlanningRecord';
import TaskRow from '../../components/work/TaskRow';
import { Button, Choices, Progress, Tile } from '../../components/common/Controls';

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
  const [agenda, setAgenda] = useState('Items with dates');
  const upcoming = useMemo(() => {
    if (agenda === 'Items with dates') return firstMatching(summary.tasks, 5, task => task.due);
    // Keep only the earliest five open deadlines, preserving order on ties.
    const next = [];
    for (const task of summary.tasks) {
      if (task.done || !task.due || task.due < today) continue;
      const index = next.findIndex(row => row.due > task.due);
      if (index >= 0) next.splice(index, 0, task);
      else if (next.length < 5) next.push(task);
      if (next.length > 5) next.pop();
    }
    return next;
  }, [agenda, summary.tasks, today]);
  return <>
    <CalendarPanel items={summary.tasks} todayKey={today} initialDay={initialDay} onSelect={select} />
    <Text style={s.heading}>{selected}</Text>
    {!tasks.length && <Text style={s.muted}>No work items due on this day.</Text>}
    {tasks.map(t => <TaskRow key={t.id} task={t} onOpen={() => openItem(t.id)} />)}
    <Panel title="Upcoming work">
      <View style={s.space}>
        <Choices options={['Items with dates', 'Next five open deadlines']} value={agenda} onChange={setAgenda} />
        {!upcoming.length && <Text style={s.muted}>{agenda === 'Items with dates' ? 'No dated work items yet.' : 'No upcoming deadlines.'}</Text>}
        {upcoming.map(t => <Tile key={t.id} title={t.title} note={t.id + ' · ' + t.due} onPress={() => openItem(t.id)} />)}
      </View>
    </Panel>
  </>;
}

export function Pages() {
  const { data, refreshing, refresh } = useWorkspace();
  const [expanded, setExpanded] = useState(null);
  const create = () => edit('pages');
  return <FlatList data={data.pages} keyExtractor={page => page.id} contentContainerStyle={s.content}
    refreshing={refreshing} onRefresh={() => refresh('Pages')} initialNumToRender={4}
    ListHeaderComponent={<View style={s.space}>
      <View style={s.between}><Text style={s.title}>Pages & wiki</Text>
        <Button onPress={create}>＋ New page</Button></View>
      <Text style={s.muted}>Capture decisions, specs, and ideas where the whole guild can find them.</Text>
    </View>}
    ListEmptyComponent={<Text style={s.muted}>No pages yet. Write your first page.</Text>}
    renderItem={({ item: p }) => <NeoBox radius={14} offset={2} borderWidth={2} contentStyle={wiki.row}>
      <Pressable accessibilityRole="button" accessibilityLabel={'Edit page ' + p.title}
        onPress={() => edit('pages', { id: p.id })} style={({ pressed }) => [wiki.card, pressed && s.pressed]}>
        <View style={wiki.icon}><Text style={wiki.symbol}>{p.icon || '📝'}</Text></View>
        <View style={[s.flex, s.tight]}>
          <View style={s.between}><Text style={s.tag}>{p.category || 'Wiki'}</Text>
            {!!p.updated && <Text style={s.muted}>{p.updated}</Text>}</View>
          <Text style={wiki.title}>{p.title}</Text>
          {!!p.preview && <Text numberOfLines={1} style={s.muted}>{p.preview.slice(0, 160)}</Text>}
          {!!p.author && <Text style={s.muted}>By {p.author}</Text>}
        </View>
        <Text style={s.heading}>→</Text>
      </Pressable>
      {expanded === p.id && <View style={wiki.preview}><Markdown text={p.preview || ''} /></View>}
      <View style={wiki.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel={'Preview ' + p.title}
          accessibilityState={{ expanded: expanded === p.id }} onPress={() => setExpanded(expanded === p.id ? null : p.id)}
          style={wiki.read}><Text style={s.label}>{expanded === p.id ? 'Hide preview' : 'Preview'}</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={'Read page ' + p.title}
          onPress={() => openPage(p.id)} style={wiki.read}><Text style={s.label}>Read page</Text></Pressable>
      </View>
    </NeoBox>}
    ListFooterComponent={<NeoBox contentStyle={wiki.footer}>
      <Text accessible={false} style={wiki.books}>📚</Text>
      <Text style={wiki.title}>Your guild&apos;s shared memory</Text>
      <Text style={[s.muted, wiki.center]}>Pages turn loose ideas into durable context. Link them to work items, projects, and cycles so every quest has a story behind it.</Text>
      <Button color={colors.cream} onPress={create}>Create your first note →</Button>
    </NeoBox>} />;
}

const wiki = StyleSheet.create({
  row: { overflow: 'hidden' },
  card: { flexDirection: 'row', alignItems: 'center', padding: 13, gap: 10 },
  icon: { minWidth: 42, minHeight: 42, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.gold, borderColor: colors.ink, borderWidth: 2, borderRadius: 12 },
  symbol: { fontSize: 21 },
  title: { fontFamily: fonts.title, fontSize: 20, color: colors.ink },
  preview: { padding: 13 },
  actions: { flexDirection: 'row', borderTopWidth: 1, borderColor: colors.line },
  read: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: 18, gap: 12, alignItems: 'center' },
  books: { fontSize: 43 },
  center: { textAlign: 'center' },
});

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
