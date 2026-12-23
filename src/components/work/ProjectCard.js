import { ProjectCard as styles } from '../../styles/dashboard';
import React from 'react';
import { View, Text } from 'react-native';
import NeoBox from '../common/NeoBox';
import { colors } from '../../styles/theme';

export default function ProjectCard({ project, width = undefined, onPress }) {
  const fill = colors[project.color] || colors.mint;
  return (
    <NeoBox offset={2} radius={14} borderWidth={2} backgroundColor={colors.cream} onPress={onPress}
      style={{ width }} contentStyle={styles.card}>
      <View style={styles.top}>
        <NeoBox offset={0} radius={9} borderWidth={1.5} contentStyle={styles.icon}>
          <Text style={styles.emoji}>{project.icon}</Text>
        </NeoBox>
        <View style={styles.count}><Text style={styles.countText}>{project.quests} quests</Text></View>
      </View>

      <Text style={styles.name}>{project.name}</Text>
      <Text style={styles.small}>{project.key}{project.members != null ? ' · ' + project.members + ' members' : ''}</Text>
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
        <View style={styles.avatars}>
          {project.avatars.map((a, i) => (
            <View key={i} style={[styles.mini, { marginLeft: i ? -3 : 0 }]}>
              <Text style={styles.miniEmoji}>{a}</Text>
            </View>
          ))}
        </View>
      </View>
    </NeoBox>
  );
}
