import { useMemo, useRef } from 'react';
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
import { firstMatching, transition } from '../workspace/model';
import { ui as s } from '../styles/ui';

const allProjects = () => go('Projects');
const openProject = p => go('Work items', { project: p.id });

export default function Home() {
  const { data, save, summary, refresh, refreshing, user, today } = useWorkspace();
  const { remaining, completed, campaigns, tasks } = summary;
  const active = useMemo(() => campaigns.filter(p => !p.archived), [campaigns]);
  const scroll = useRef(null);
  const membersY = useRef(0);
  const cycle = data.cycles.find(c => c.status === 'Current');
  function completeQuest(item) {
    return save('items', transition(item, 'Done'), item.id, 'Quest completed. Well done!');
  }

  return <Screen title="Home" refreshable scrollRef={scroll} onMembers={() => scroll.current?.scrollTo({ y: membersY.current })}>
    <Welcome name={user?.display_name} />
    <View style={s.between}>
      <Button onPress={() => edit('items')}>＋ Create work item</Button>
      <Button disabled={refreshing} onPress={() => refresh()}>Refresh</Button>
    </View>
    <StatsRow remaining={remaining} completed={completed} cycle={cycle} />
    <CampaignsPanel projects={active} onAll={allProjects} onOpenProject={openProject} />
    <QuestsPanel today={today} tasks={firstMatching(tasks, 4, task => !task.done)} onComplete={completeQuest}
      onViewAll={() => go('Work items')} refreshing={refreshing} />
    <Panel title="Latest activity 🌱" subtitle="Recently created work across your projects" actionLabel="View all →" onAction={() => go('Work items')}>
      <View style={s.space}>
        {!tasks.length && <Text style={s.muted}>No work items yet.</Text>}
        {tasks.slice(0, 5).map(item => <Tile key={item.id} title={item.title}
          note={[item.id, item.assignee, item.status, item.due || 'No due date'].join(' · ')} onPress={() => openItem(item.id)} />)}
      </View>
    </Panel>
    <CycleSummary cycle={cycle} />
    <CalendarPanel todayKey={today} items={tasks} onSelect={day => go('Calendar', { day })} />
    <View onLayout={e => { membersY.current = e.nativeEvent.layout.y; }}><MembersPanel members={data.members} onManage={() => go('Team')} /></View>
  </Screen>;
}
