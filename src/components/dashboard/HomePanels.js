import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Welcome as welcome, CampaignsPanel as campaigns, QuestsPanel as quests } from '../../styles/dashboard';
import { ui } from '../../styles/ui';
import Panel from '../common/Panel';
import ProjectCard from '../work/ProjectCard';
import TaskRow from '../work/TaskRow';

export function Welcome({ name }) {
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(new Date());
  return (
    <View>
      <Text style={welcome.eyebrow}>{`${weekday} · Guild headquarters`.toUpperCase()}</Text>
      <Text style={welcome.h1}>Welcome back, {name || 'Guildmaster'}! ✨</Text>
      <Text style={welcome.p}>Your party has been busy. Here&apos;s the latest from across your campaigns.</Text>
    </View>
  );
}

export function CampaignsPanel({ projects, onOpenProject, onAll }) {
  const { width: screenW } = useWindowDimensions();
  const containerW = Math.min(screenW, 480);
  const cardW = Math.round((containerW - 30 - 26) * 0.78);

  return (
    <Panel title="Your active campaigns 🗺️" subtitle="A quick look at the projects your guild is building"
      actionLabel="All projects →" onAction={onAll}>
      {!projects.length && <Text style={ui.muted}>No active projects. Open All projects to add one.</Text>}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        snapToInterval={cardW + 12} decelerationRate="fast" contentContainerStyle={campaigns.list}>
        {projects.map((p) => (
          <ProjectCard key={p.id} project={p} width={cardW} onPress={() => onOpenProject(p)} />
        ))}
      </ScrollView>
    </Panel>
  );
}

export function QuestsPanel({ tasks, onToggle, onViewAll }) {
  return (
    <Panel title="Immediate quests ⚔️" subtitle="Your next moves" actionLabel="View all" onAction={onViewAll}>
      <View style={quests.list}>
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} onToggle={() => onToggle(t.id)} />
        ))}
      </View>
    </Panel>
  );
}
