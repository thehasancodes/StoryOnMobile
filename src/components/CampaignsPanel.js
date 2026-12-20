import { CampaignsPanel as styles } from '../styles/dashboard';
import React from 'react';
import { ScrollView, Text, useWindowDimensions } from 'react-native';
import { ui } from '../styles/ui';
import Panel from './Panel';
import ProjectCard from './ProjectCard';

export default function CampaignsPanel({ projects, onOpenProject, onAll }) {
  const { width: screenW } = useWindowDimensions();
  const containerW = Math.min(screenW, 480);
  const cardW = Math.round((containerW - 30 - 26) * 0.78);

  return (
    <Panel title="Your active campaigns 🗺️" subtitle="A quick look at the projects your guild is building"
      actionLabel="All projects →" onAction={onAll}>
      {!projects.length && <Text style={ui.muted}>No active projects. Open All projects to add one.</Text>}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        snapToInterval={cardW + 12} decelerationRate="fast" contentContainerStyle={styles.list}>
        {projects.map((p) => (
          <ProjectCard key={p.id} project={p} width={cardW} onPress={() => onOpenProject(p)} />
        ))}
      </ScrollView>
    </Panel>
  );
}
