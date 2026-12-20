import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import NeoBox from './NeoBox';
import Panel from './Panel';
import { colors, fonts } from '../theme';

const statusColor = { Online: colors.green, Away: colors.gold, Invited: colors.purple };

function MemberCard({ member }) {
  return (
    <View style={styles.card}>
      <View style={[styles.avatar, { backgroundColor: member.tone }]}>
        <Text style={{ fontSize: 19 }}>{member.avatar}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.name} numberOfLines={1}>{member.name}</Text>
        <Text style={styles.sub} numberOfLines={1}>{member.role} · {member.status}</Text>
      </View>
      <View accessibilityLabel={member.status}
        style={[styles.status, { backgroundColor: statusColor[member.status] || colors.gold }]} />
    </View>
  );
}

function AddButton({ onPress }) {
  return (
    <NeoBox offset={2} radius={9} borderWidth={1.7} backgroundColor={colors.gold} onPress={onPress}
      contentStyle={{ paddingVertical: 9, paddingHorizontal: 10 }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.ink }}>＋ Add member</Text>
    </NeoBox>
  );
}

export default function MembersPanel({ members, onAdd }) {
  return (
    <Panel title="Guild members 🛡️" subtitle={`${members.length} heroes in your party`}
      action={<AddButton onPress={onAdd} />}>
      <View style={{ gap: 7 }}>
        {members.map((m, i) => <MemberCard key={`${m.name}-${i}`} member={m} />)}
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 9, borderWidth: 1.5, borderColor: colors.line, borderRadius: 10, backgroundColor: '#fffdf8' },
  avatar: { width: 36, height: 36, borderRadius: 9, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  status: { width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: colors.ink },
});
