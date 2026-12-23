import { StatsRow as styles } from '../../styles/dashboard';
import React from 'react';
import { View, Text } from 'react-native';
import NeoBox from '../common/NeoBox';
import { colors } from '../../styles/theme';

function StatCard({ label, value, note, icon, color }) {
  return (
    <NeoBox radius={17} backgroundColor={color} style={styles.stat} contentStyle={styles.card}>
      <View style={styles.flex}>
        <Text style={styles.label}>{label.toUpperCase()}</Text>
        <Text style={styles.number}>{value}</Text>
        <Text style={styles.note}>{note}</Text>
      </View>
      <NeoBox offset={2} radius={12} borderWidth={2} contentStyle={styles.icon}>
        <Text style={styles.emoji}>{icon}</Text>
      </NeoBox>
    </NeoBox>
  );
}

export default function StatsRow({ remaining, completed, cycle }) {
  return (
    <View style={styles.row}>
      <StatCard label="Active work items" value={remaining} note="Still on your quest list" icon="📜" color={colors.mint} />
      <StatCard label="Completed work" value={completed} note="Across this workspace" icon="🏆" color={colors.green} />
      <StatCard label="Cycle progress" value={(cycle?.progress ?? 0) + '%'} note={cycle?.name || 'No active cycle'} icon="◷" color={colors.purple} />
    </View>
  );
}
