import { QuestsPanel as styles } from '../styles/dashboard';
import React from 'react';
import { View } from 'react-native';
import Panel from './Panel';
import TaskRow from './TaskRow';

export default function QuestsPanel({ tasks, onToggle, onViewAll }) {
  return (
    <Panel title="Immediate quests ⚔️" subtitle="Your next moves" actionLabel="View all" onAction={onViewAll}>
      <View style={styles.list}>
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} onToggle={() => onToggle(t.id)} />
        ))}
      </View>
    </Panel>
  );
}
