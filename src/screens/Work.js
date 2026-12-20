import { useMemo, useState } from 'react';
import { FlatList, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useWorkspace } from '../Workspace';
import { back, edit, go, openItem, openPage, sections } from '../navigation';
import { groupedWork, searchCommands } from '../workFeatures';
import { matches, transition } from '../model';
import { statuses } from '../data';
import { ui as s } from '../styles/ui';
import { colors } from '../styles/theme';
import ProjectCard from '../components/ProjectCard';
import TaskRow from '../components/TaskRow';
import Panel from '../components/Panel';
import { Button, Choices, Field, Tile } from '../components/Controls';

export function Projects() {
  const { summary, save } = useWorkspace();
  const [filter, setFilter] = useState('Active');
  const projects = summary.campaigns.filter(p => !!p.archived === (filter === 'Archived'));
  return <>
    <View style={s.between}>
      <Text style={s.title}>Projects</Text>
      <Button onPress={() => edit('projects')}>＋ New project</Button>
    </View>
    <Choices options={['Active', 'Archived']} value={filter} onChange={setFilter} />
    {!projects.length && <Text style={s.muted}>No {filter.toLowerCase()} projects.</Text>}
    {projects.map(p => <View key={p.id} style={s.tight}>
      <ProjectCard project={p} onPress={() => go('Work items', { project: p.id })} />
      <View style={s.wrap}>
        <Button color={colors.cream} onPress={() => edit('projects', { id: p.id })}>Edit</Button>
        <Button color={colors.cream} onPress={() => save('projects', { archived: !p.archived }, p.id)}>
          {p.archived ? 'Restore' : 'Archive'}
        </Button>
      </View>
    </View>)}
  </>;
}

export function WorkList({ search = false }) {
  const params = useLocalSearchParams();
  return <WorkListContent key={JSON.stringify([params.project || '', params.view || ''])} params={params} search={search} />;
}

function WorkListContent({ params, search }) {
  const { data, summary } = useWorkspace();
  const [query, setQuery] = useState('');
  const [project, setProject] = useState(params.project || '');
  const [filter, setFilter] = useState('All');
  const [group, setGroup] = useState('None');
  const view = data.views.find(v => v.id === params.view);
  const term = query.trim().toLowerCase();
  const results = useMemo(() => summary.tasks.filter(t =>
    (!project || project === t.project) && (!view || matches(t, view.rules, data.projects)) &&
    (filter === 'All' || (filter === 'Mine' && t.assignee === 'Guildmaster') ||
      (filter === 'Urgent' && t.priority === 'High') || (filter === 'Open' && !t.done)) &&
    [t.id, t.title, t.description, t.assignee, t.meta, ...t.labels].join(' ').toLowerCase().includes(term)
  ), [summary, project, filter, term, view, data.projects]);

  const commands = search ? searchCommands(data, sections, query) : [];
  function run(command) {
    if (command.action === 'create') edit(command.target);
    else if (command.action === 'project') go('Work items', { project: command.target });
    else if (command.action === 'page') openPage(command.target);
    else go(command.target);
  }
  return <FlatList data={groupedWork(results, search ? 'None' : group, data.projects)} keyExtractor={row => row.id} keyboardShouldPersistTaps="handled"
    contentContainerStyle={s.content} ListHeaderComponent={<View style={s.space}>
      <Field label={view?.name || (search ? 'Command palette' : 'Search work items')}
        placeholder="Search items, pages, projects or commands" value={query} onChange={setQuery} autoFocus={search}
        onSubmitEditing={() => { if (search && commands[0]) run(commands[0]); else if (search && results[0]) openItem(results[0].id); }}
        onKeyPress={event => { if (search && event.nativeEvent.key === 'Escape') back(); }} />
      {search ? <View style={s.space}>
        <Text style={s.muted}>Type to narrow commands and work items. Enter runs the first command; Escape closes search.</Text>
        {(term ? commands : commands.slice(0, 8)).map(command => <Button key={command.id} color={colors.cream} onPress={() => run(command)}>{command.label}</Button>)}
      </View> : <>
        <Choices options={['All', 'Mine', 'Urgent', 'Open']} value={filter} onChange={setFilter} />
        <Choices options={[['', 'All projects'], ...data.projects.map(p => [p.id, p.name])]} value={project} onChange={setProject} />
        <Choices label="Group by" options={['None', 'Status', 'Priority', 'Assignee', 'Project']} value={group} onChange={setGroup} />
      </>}
      <View style={s.between}>
        <Text style={s.heading}>{results.length} work items</Text>
        <Button onPress={() => edit('items', { project })}>＋ Add item</Button>
      </View>
    </View>}
    ListEmptyComponent={<Text style={s.muted}>No work items match these filters.</Text>}
    renderItem={({ item }) => <View style={s.space}>{!!item.heading && <Text style={s.heading}>{item.heading}</Text>}
      <TaskRow task={item.task} compact={data.settings.compact} onOpen={() => openItem(item.task.id)} /></View>} />;
}

function BoardCard({ item }) {
  const { save } = useWorkspace();
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  async function move(status) {
    if (saving || status === item.status) return;
    setSaving(true);
    try {
      if (await save('items', transition(item, status), item.id, item.id + ' moved to ' + status)) setExpanded(false);
    } finally { setSaving(false); }
  }
  return <View style={s.tight}>
    <TaskRow task={item} onOpen={() => openItem(item.id)} />
    <Button color={colors.cream} disabled={saving} accessibilityLabel={(expanded ? 'Cancel moving ' : 'Move ') + item.id}
      onPress={() => setExpanded(!expanded)}>{saving ? 'Saving...' : expanded ? 'Cancel move' : 'Move'}</Button>
    {expanded && <Choices label={'Move ' + item.id + ' to'} options={statuses} value={item.status} onChange={move} disabled={saving} />}
  </View>;
}

export function Board() {
  const { summary } = useWorkspace();
  return <>
    <Text style={s.title}>Board</Text>
    <Text style={s.muted}>Swipe across the columns. Use Move to change status, or tap a quest for details.</Text>
    <ScrollView horizontal snapToInterval={277} decelerationRate="fast" contentContainerStyle={s.lanes}>
      {statuses.map(status => {
        const items = summary.tasks.filter(item => item.status === status);
        return <View style={s.lane} key={status}>
          <View style={s.between}>
            <Text style={s.heading}>{status} · {items.length}</Text>
            <Button onPress={() => edit('items', { status })}>＋</Button>
          </View>
          {items.map(item => <BoardCard key={item.id} item={item} />)}
        </View>;
      })}
    </ScrollView>
  </>;
}

const ruleFields = [['priority', 'Priority'], ['status', 'Status'], ['assignee', 'Assignee'],
  ['project', 'Project'], ['labels', 'Label'], ['due', 'Due date']];
export function SavedViews() {
  const { data, save, remove } = useWorkspace();
  const [name, setName] = useState('High priority work');
  const [rules, setRules] = useState([{ field: 'priority', operator: 'is', value: 'High' },
    { field: 'status', operator: 'is not', value: 'Done' }]);
  const [id, setId] = useState(null);
  const count = data.items.filter(item => matches(item, rules, data.projects)).length;
  function update(index, key, value) {
    setRules(rules.map((r, i) => i === index ? { ...r, [key]: value } : r));
  }
  async function submit() {
    if (await save('views', { name: name.trim(), rules }, id, 'View saved.')) {
      setId(null); setName(''); setRules([]);
    }
  }
  return <>
    <Field label="View name" value={name} onChange={setName} />
    {rules.map((rule, i) => <Panel key={i} title={'Filter ' + (i + 1)} actionLabel="Remove"
      onAction={() => setRules(rules.filter((_, index) => index !== i))}>
      <View style={s.space}>
        <Choices options={ruleFields} value={rule.field} onChange={v => update(i, 'field', v)} />
        <Choices options={['is', 'is not', 'contains', 'is empty']} value={rule.operator} onChange={v => update(i, 'operator', v)} />
        {rule.operator !== 'is empty' && <Field label="Value" value={rule.value} onChange={v => update(i, 'value', v)} />}
      </View>
    </Panel>)}
    <Button color={colors.cream} onPress={() => setRules([...rules, { field: 'labels', operator: 'contains', value: '' }])}>＋ Add filter</Button>
    <Button disabled={!name.trim() || rules.some(r => r.operator !== 'is empty' && !r.value.trim())} onPress={submit}>Save view · {count} matches</Button>
    {data.views.map(v => <Tile key={v.id} title={v.name}>
      <View style={s.wrap}>
        <Button onPress={() => go('Work items', { view: v.id })}>Open</Button>
        <Button color={colors.cream} onPress={() => { setName(v.name); setRules(v.rules); setId(v.id); }}>Edit filters</Button>
        <Button color={colors.cream} onPress={async () => {
          if (await remove('views', v.id) && id === v.id) { setId(null); setName(''); setRules([]); }
        }}>Delete view</Button>
      </View>
    </Tile>)}
  </>;
}
