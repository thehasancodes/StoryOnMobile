import { useRef } from 'react';
import { Text, View } from 'react-native';
import Screen from '../components/Screen';
import Welcome from '../components/Welcome';
import StatsRow from '../components/StatsRow';
import CampaignsPanel from '../components/CampaignsPanel';
import QuestsPanel from '../components/QuestsPanel';
import CalendarPanel from '../components/CalendarPanel';
import Panel from '../components/Panel';
import { Progress, Tile } from '../components/Controls';
import Team from '../screens/Team';
import { go } from '../navigation';
import { useWorkspace } from '../Workspace';
import { planningScope, transition } from '../model';
import { useToday } from '../hooks';
import { cycleCountdown, planningDateLabel, planningEvents } from '../planningDates';
import { ui as s } from '../styles/ui';

export default function Home() {
  const { data, save, summary } = useWorkspace();
  const today = useToday();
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
    <Welcome />
    <StatsRow remaining={remaining} completed={completed} />
    <CampaignsPanel projects={campaigns.filter(p => !p.archived)} onAll={() => go('Projects')}
      onOpenProject={p => go('Work items', { project: p.id })} />
    <QuestsPanel tasks={tasks.slice(0, 4)} onToggle={toggle} onViewAll={() => go('Work items')} />
    {cycle && <Panel title={cycle.name} subtitle={planningDateLabel('cycles', cycle)} actionLabel="Cycles →" onAction={() => go('Cycles')}>
      <Progress value={planningScope(data, 'cycles', cycle.id).progress} />
      <Text style={s.muted}>{cycleCountdown(cycle, today)}</Text>
    </Panel>}
    <CalendarPanel items={tasks} events={planningEvents(data)} onSelect={day => go('Calendar', { day })} />
    <View onLayout={e => { membersY.current = e.nativeEvent.layout.y; }}><Team /></View>
    {data.settings.updates && <Panel title="Recent activity" actionLabel="Audit log →" onAction={() => go('Audit log')}>
      <View style={s.space}>{data.audit.slice(0, 3).map(a =>
        <Tile key={a.id} title={a.actor + ' ' + a.action} note={[a.target, a.time].filter(Boolean).join(' · ')} />)}</View>
    </Panel>}
  </Screen>;
}
