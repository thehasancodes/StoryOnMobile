import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme';

const priorityBg = { high: '#ffd7da', medium: '#fff0be', low: '#d7f8ed' };

export default function TaskRow({ task, onToggle }) {
  return (
    <Pressable onPress={onToggle} accessibilityRole="checkbox" accessibilityState={{ checked: task.done }}
      style={styles.row}>
      <View style={[styles.box, task.done && { backgroundColor: colors.mint }]}>
        {task.done && <Text style={styles.check}>✓</Text>}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, task.done && styles.done]}>{task.title}</Text>
        <Text style={styles.meta}>{task.meta}</Text>
      </View>
      <View style={[styles.badge, { backgroundColor: priorityBg[task.tone] }]}>
        <Text style={styles.badgeText}>{task.priority}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 61, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 8, borderWidth: 1.5, borderColor: colors.line, borderRadius: 11, backgroundColor: colors.cream },
  box: { width: 23, height: 23, borderRadius: 6, borderWidth: 1.8, borderColor: colors.ink, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  check: { fontSize: 15, fontFamily: fonts.bold, color: colors.ink, marginTop: -2 },
  title: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 16, color: colors.ink },
  done: { color: '#999', textDecorationLine: 'line-through' },
  meta: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, marginTop: 3 },
  badge: { paddingVertical: 4, paddingHorizontal: 6, borderWidth: 1, borderColor: colors.ink, borderRadius: 6 },
  badgeText: { fontFamily: fonts.bold, fontSize: 9, color: colors.ink },
});
