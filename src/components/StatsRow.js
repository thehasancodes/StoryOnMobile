import { StatsRow as styles } from '../styles/dashboard';
import React from 'react';
import { View, Text } from 'react-native';
import NeoBox from './NeoBox';
import { colors } from '../styles/theme';

function StatCard({ label, value, note, icon, color }) {
  return (
    <NeoBox radius={17} backgroundColor={color} style={styles.flex} contentStyle={styles.card}>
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

export default function StatsRow({ remaining, completed }) {
  return (
    <View style={styles.row}>
      <StatCard label="Tasks remaining" value={remaining} note="Still on your quest list" icon="📜" color={colors.mint} />
      <StatCard label="Quests completed" value={completed} note="A fine day's work!" icon="🏆" color={colors.green} />
    </View>
  );
}
