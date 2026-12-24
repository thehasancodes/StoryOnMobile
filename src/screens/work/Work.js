import { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useWorkspace } from '../../workspace/Workspace';
import { back, edit, go, openItem, openPage, sections } from '../../navigation/navigation';
import { groupedWork, searchCommands } from '../../utils/workFeatures';
import { ui as s } from '../../styles/ui';
import { colors } from '../../styles/theme';
import DeleteButton from '../../components/common/DeleteButton';
import ProjectCard from '../../components/work/ProjectCard';
import TaskRow from '../../components/work/TaskRow';
import { Button, Choices, Field, Tile } from '../../components/common/Controls';

export function Projects() {
  const { summary, refresh, refreshing } = useWorkspace();
  const [filter, select] = useState('All projects');
  const projects = useMemo(() => filter === 'All projects' ? summary.campaigns
    : summary.campaigns.filter(p => !!p.archived === (filter === 'Archived')), [summary.campaigns, filter]);
  const create = () => edit('projects');
  return <FlatList data={projects} keyExtractor={p => p.id} initialNumToRender={5}
    refreshing={refreshing} onRefresh={() => refresh('Projects')} contentContainerStyle={s.content}
    ListHeaderComponent={<View style={s.space}>
      <View style={s.between}>
        <Text style={s.title}>Projects</Text>
        <Button onPress={create}>+ New project</Button>
      </View>
      <Text style={s.muted}>{projects.length} projects</Text>
      <Choices options={['All projects', 'Active', 'Archived']} value={filter} onChange={select} />
    </View>}
    ListEmptyComponent={<Text style={s.muted}>{filter === 'All projects' ? 'No projects yet. Create your first project.' : 'No matching projects in this workspace response.'}</Text>}
    ListFooterComponent={<Tile title="＋ Create a project" note="Start a new campaign for your guild." onPress={create} />}
    renderItem={({ item: p }) => <View style={s.space}>
      <ProjectCard project={p} onPress={() => go('Work items', { project: p.id })} />
      <DeleteButton resource="projects" record={p} />
    </View>} />;
}

export function WorkList({ search = false }) {
  const params = useLocalSearchParams();
  return <WorkListContent key={JSON.stringify([params.project || ''])} params={params} search={search} />;
}

function WorkListContent({ params, search }) {
  const { data, summary, user, refresh, refreshing } = useWorkspace();
  const [query, setQuery] = useState('');
  const [project, setProject] = useState(params.project || '');
  const [filter, setFilter] = useState('All');
  const [group, setGroup] = useState('None');
  const term = query.trim().toLowerCase();
  const results = useMemo(() => summary.tasks.filter(t =>
    (!project || project === t.project) &&
    (filter === 'All' || (filter === 'Mine' && t.assignee === user?.display_name) ||
      (filter === 'Urgent' && t.priority === 'High') || (filter === 'Open' && !t.done)) &&
    (!term || [t.id, t.title, t.description, t.assignee, t.meta, ...t.labels].join(' ').toLowerCase().includes(term))
  ), [summary, project, filter, term, user?.display_name]);

  const { projects, pages } = data;
  const rows = useMemo(() => groupedWork(results, search ? 'None' : group, projects), [results, search, group, projects]);
  const options = useMemo(() => search ? searchCommands({ projects, pages }, sections, '') : [], [search, projects, pages]);
  const commands = useMemo(() => term ? options.filter(option => option.label.toLowerCase().includes(term)) : options, [term, options]);
  function run(command) {
    if (command.action === 'create') edit(command.target);
    else if (command.action === 'project') go('Work items', { project: command.target });
    else if (command.action === 'page') openPage(command.target);
    else go(command.target);
  }
  return <FlatList refreshing={refreshing} onRefresh={() => refresh(search ? 'Search' : 'Work items')}
    data={rows} initialNumToRender={8} keyExtractor={row => row.id} keyboardShouldPersistTaps="handled"
    contentContainerStyle={s.content} ListHeaderComponent={<View style={s.space}>
      <Field label={search ? 'Command palette' : 'Search work items'}
        placeholder="Search items, pages, projects or commands" value={query} onChange={setQuery} autoFocus={search}
        onSubmitEditing={() => { if (search && commands[0]) run(commands[0]); else if (search && results[0]) openItem(results[0].id); }}
        onKeyPress={event => { if (search && event.nativeEvent.key === 'Escape') back(); }} />
      {search ? <View style={s.space}>
        <Text style={s.muted}>Type to narrow commands and work items. Enter runs the first command; Escape closes search.</Text>
        <Text style={s.tag}>QUICK ACTIONS</Text>
        {(term ? commands : commands.slice(0, 12)).map(command => <Button key={command.id} color={colors.cream} onPress={() => run(command)}>{command.label}</Button>)}
      </View> : <>
        <Choices options={[['All', 'All work items'], ['Mine', 'Assigned to me'], 'Urgent', ['Open', 'Unresolved']]} value={filter} onChange={setFilter} />
        <Choices options={[['', 'All projects'], ...data.projects.map(p => [p.id, p.name])]} value={project} onChange={setProject} />
        <Choices label="Group by" options={['None', 'Status', 'Assignee', 'Project']} value={group} onChange={setGroup} />
      </>}
      <View style={s.between}>
        <Text style={s.heading}>{results.length} work items</Text>
      {data.items.length >= 1000 && <Text style={s.muted}>Results cover the latest 1,000 work items.</Text>}
        <Button onPress={() => edit('items', { project })}>＋ Add item</Button>
      </View>
    </View>}
    ListEmptyComponent={<Text style={s.muted}>No work items match these filters.</Text>}
    renderItem={({ item }) => <View style={s.space}>{!!item.heading && <Text style={s.heading}>{item.heading}</Text>}
      <TaskRow task={item.task} compact={data.settings.compact} onOpen={() => openItem(item.task.id)} /></View>} />;
}
