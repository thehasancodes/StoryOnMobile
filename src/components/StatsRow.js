import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import NeoBox from './NeoBox';
import { colors, fonts } from '../theme';

function StatCard({ label, value, note, icon, color }) {
  return (
    <NeoBox radius={17} backgroundColor={color} style={{ flex: 1 }} contentStyle={styles.card}>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{label.toUpperCase()}</Text>
        <Text style={styles.number}>{value}</Text>
        <Text style={styles.note}>{note}</Text>
      </View>
      <NeoBox offset={2} radius={12} borderWidth={2} contentStyle={styles.icon}>
        <Text style={{ fontSize: 16 }}>{icon}</Text>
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

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  card: { minHeight: 94, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 5 },
  label: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.3, color: colors.ink, opacity: 0.78 },
  number: { fontFamily: fonts.bold, fontSize: 29, lineHeight: 34, color: colors.ink, marginTop: 4 },
  note: { fontFamily: fonts.semi, fontSize: 10, color: colors.ink, opacity: 0.75 },
  icon: { width: 33, height: 33, alignItems: 'center', justifyContent: 'center' },
});
