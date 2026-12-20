import React from 'react';
import { ScrollView, useWindowDimensions } from 'react-native';
import Panel from './Panel';
import ProjectCard from './ProjectCard';

export default function CampaignsPanel({ projects, onOpenProject, onAll }) {
  const { width: screenW } = useWindowDimensions();
  const containerW = Math.min(screenW, 480);
  const cardW = Math.round((containerW - 30 - 26) * 0.78);

  return (
    <Panel title="Your active campaigns 🗺️" subtitle="A quick look at the projects your guild is building"
      actionLabel="All projects →" onAction={onAll}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        snapToInterval={cardW + 10} decelerationRate="fast" contentContainerStyle={{ gap: 10, paddingRight: 8 }}>
        {projects.map((p) => (
          <ProjectCard key={p.name} project={p} width={cardW} onPress={() => onOpenProject(p)} />
        ))}
      </ScrollView>
    </Panel>
  );
}
