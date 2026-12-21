import { MembersPanel as styles } from '../styles/dashboard';
import React from 'react';
import { View, Text } from 'react-native';
import NeoBox from './NeoBox';
import Panel from './Panel';
import { Button, Choices } from './Controls';
import { colors, statusColor } from '../styles/theme';

function MemberCard({ member, onRemove, onRole }) {
  return (
    <View style={styles.card}>
      <View style={[styles.avatar, { backgroundColor: colors[member.tone] || colors.peach }]}>
        <Text style={styles.emoji}>{member.avatar}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{member.name}</Text>
        <Text style={styles.sub} numberOfLines={1}>{member.role} · {member.status}</Text>
        {!!member.email && <Text style={styles.sub}>{member.email}</Text>}
        {onRole && member.role !== 'owner' && <Choices label="Role" options={['admin', 'member', 'viewer']} value={member.role} onChange={role => onRole(member, role)} />}
      </View>
      {onRemove && member.role !== 'owner' && <Button onPress={() => onRemove(member)}>Remove</Button>}
      <View accessibilityLabel={member.status}
        style={[styles.status, { backgroundColor: statusColor[member.status] || colors.muted }]} />
    </View>
  );
}

function AddButton({ onPress }) {
  return (
    <NeoBox offset={2} radius={9} borderWidth={1.7} backgroundColor={colors.gold} onPress={onPress}
      contentStyle={styles.button}>
      <Text style={styles.buttonText}>＋ Add member</Text>
    </NeoBox>
  );
}

export default function MembersPanel({ members, onAdd, onRemove, onRole = undefined }) {
  return (
    <Panel title="Guild members 🛡️" subtitle={`${members.length} heroes in your party`}
      action={<AddButton onPress={onAdd} />}>
      <View style={styles.list}>
        {members.map((m) => <MemberCard key={m.id} member={m} onRemove={onRemove} onRole={onRole} />)}
      </View>
    </Panel>
  );
}
