import { memo, useRef, useState } from 'react';
import { FlatList, Text, useWindowDimensions, View } from 'react-native';
import { Welcome as welcome, CampaignsPanel as campaigns, QuestsPanel as quests } from '../../styles/dashboard';
import { ui } from '../../styles/ui';
import Panel from '../common/Panel';
import ProjectCard from '../work/ProjectCard';
import { QuestRow } from '../work/TaskRow';
import { dateKey } from '../../workspace/model';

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

export const CampaignsPanel = memo(Campaigns);

function Campaigns({ projects, onOpenProject, onAll }) {
  const { width: screenW } = useWindowDimensions();
  const containerW = Math.min(screenW, 480);
  const cardW = Math.round((containerW - 30 - 26) * 0.78);

  return (
    <Panel title="Your active campaigns 🗺️" subtitle="A quick look at the projects your guild is building"
      actionLabel="All projects →" onAction={onAll}>
      {!projects.length && <Text style={ui.muted}>No active projects. Open All projects to add one.</Text>}
      <FlatList horizontal showsHorizontalScrollIndicator={false} data={projects}
        initialNumToRender={3} keyExtractor={p => p.id} snapToInterval={cardW + 12}
        decelerationRate="fast" contentContainerStyle={campaigns.list}
        renderItem={({ item }) => <ProjectCard project={item} width={cardW} onPress={() => onOpenProject(item)} />} />
    </Panel>
  );
}

export function QuestsPanel({ tasks, onComplete, onViewAll, refreshing = false, today = dateKey(new Date()) }) {
  const [savingId, setSavingId] = useState(null);
  const saving = useRef(false);
  const disabled = refreshing || savingId !== null;
  async function complete(task) {
    if (disabled || saving.current) return;
    saving.current = true;
    setSavingId(task.id);
    try { await onComplete(task); }
    finally {
      saving.current = false;
      setSavingId(null);
    }
  }
  return (
    <Panel title="Immediate quests ⚔️" subtitle={tasks.length ? 'Tap a quest to complete it' : undefined}
      actionLabel="View all" onAction={onViewAll}>
      <View style={quests.list}>
        {!tasks.length && <Text style={quests.empty}>No open quests to show.</Text>}
        {tasks.map(task => (
          <QuestRow key={task.id} task={task} today={today} saving={savingId === task.id}
            disabled={disabled} onComplete={() => complete(task)} />
        ))}
      </View>
    </Panel>
  );
}
