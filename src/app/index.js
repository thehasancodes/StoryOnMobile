import { useRef } from 'react';
import { Text, View } from 'react-native';
import Screen from '../components/layout/Screen';
import { CampaignsPanel, QuestsPanel, Welcome } from '../components/dashboard/HomePanels';
import StatsRow from '../components/dashboard/StatsRow';
import CalendarPanel from '../components/planning/CalendarPanel';
import Panel from '../components/common/Panel';
import { Button, Tile } from '../components/common/Controls';
import MembersPanel from '../components/dashboard/MembersPanel';
import CycleSummary from '../components/planning/CycleSummary';
import { edit, go, openItem } from '../navigation/navigation';
import { useWorkspace } from '../workspace/Workspace';
import { transition } from '../workspace/model';
import { ui as s } from '../styles/ui';

export default function Home() {
  const { data, save, summary, refresh, user, preview } = useWorkspace();
  const { remaining, completed, campaigns, tasks } = summary;
  const scroll = useRef(null);
  const membersY = useRef(0);
  const cycle = data.cycles.find(c => c.status === 'Current');
  function toggle(id) {
    const item = tasks.find(t => t.id === id);
    const status = item.done ? item.previous || 'Todo' : 'Done';
    save('items', transition(item, status), id, item.done ? 'Quest reopened.' : 'Quest completed. Well done!');
  }

  return <Screen title="Home" scrollRef={scroll} onMembers={() => scroll.current?.scrollTo({ y: membersY.current })}>
    {preview && <Text style={s.tag}>{preview.banner}</Text>}
    <Welcome name={user?.display_name} />
    <View style={s.between}>
      <Button onPress={() => edit('items')}>＋ Create work item</Button>
      <Button onPress={refresh}>Refresh</Button>
    </View>
    <StatsRow remaining={remaining} completed={completed} cycle={cycle} />
    <CampaignsPanel projects={campaigns.filter(p => !p.archived)} onAll={() => go('Projects')}
      onOpenProject={p => go('Work items', { project: p.id })} />
    <QuestsPanel tasks={tasks.filter(task => !task.done).slice(0, 4)} onToggle={toggle} onViewAll={() => go('Work items')} />
    <Panel title="Latest activity 🌱" subtitle="Recent work across your projects" actionLabel="View all →" onAction={() => go('Work items')}>
      <View style={s.space}>
        {!tasks.length && <Text style={s.muted}>No work items yet.</Text>}
        {tasks.slice(0, 5).map(item => <Tile key={item.id} title={item.title}
          note={[item.id, item.assignee, item.status, item.due || 'No due date'].join(' · ')} onPress={() => openItem(item.id)} />)}
      </View>
    </Panel>
    <CycleSummary cycle={cycle} />
    <CalendarPanel items={tasks} onSelect={day => go('Calendar', { day })} />
    <View onLayout={e => { membersY.current = e.nativeEvent.layout.y; }}><MembersPanel members={data.members} onManage={() => go('Team')} /></View>
  </Screen>;
}
