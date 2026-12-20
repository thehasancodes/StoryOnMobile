import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import NeoBox from './NeoBox';
import { colors, fonts } from '../theme';

export default function ProjectCard({ project, width, onPress }) {
  const fill = colors[project.color];
  return (
    <NeoBox offset={2} radius={14} borderWidth={2} backgroundColor="#fffdf7" onPress={onPress}
      style={{ width }} contentStyle={styles.card}>
      <View style={styles.top}>
        <NeoBox offset={0} radius={9} borderWidth={1.5} contentStyle={styles.icon}>
          <Text style={{ fontSize: 16 }}>{project.icon}</Text>
        </NeoBox>
        <View style={styles.count}><Text style={styles.countText}>{project.quests} quests</Text></View>
      </View>

      <Text style={styles.name}>{project.name}</Text>
      <Text style={styles.desc}>{project.description}</Text>

      <View style={styles.progressLabel}>
        <Text style={styles.small}>Campaign progress</Text>
        <Text style={styles.small}>{project.progress}%</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${project.progress}%`, backgroundColor: fill }]} />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footText}>{project.completed}</Text>
        <View style={{ flexDirection: 'row' }}>
          {project.avatars.map((a, i) => (
            <View key={i} style={[styles.mini, { marginLeft: i ? -3 : 0 }]}>
              <Text style={{ fontSize: 12 }}>{a}</Text>
            </View>
          ))}
        </View>
      </View>
    </NeoBox>
  );
}

const styles = StyleSheet.create({
  card: { padding: 12 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  icon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  count: { paddingVertical: 3, paddingHorizontal: 6, borderWidth: 1, borderColor: colors.ink, borderRadius: 99, backgroundColor: '#f1e9d9' },
  countText: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink },
  name: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, marginTop: 9, marginBottom: 4 },
  desc: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, marginBottom: 13 },
  progressLabel: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  small: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink },
  track: { height: 9, borderWidth: 1.5, borderColor: colors.ink, borderRadius: 99, backgroundColor: '#eee7dc', overflow: 'hidden' },
  fill: { height: '100%', borderRightWidth: 1.5, borderColor: colors.ink, borderRadius: 99 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 9 },
  footText: { fontFamily: fonts.semi, fontSize: 11, color: colors.muted },
  mini: { width: 22, height: 22, borderRadius: 7, borderWidth: 1, borderColor: colors.ink, backgroundColor: '#ffe2a0', alignItems: 'center', justifyContent: 'center' },
});
