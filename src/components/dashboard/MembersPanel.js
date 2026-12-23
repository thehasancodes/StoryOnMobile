import { MembersPanel as styles } from '../../styles/dashboard';
import React from 'react';
import { View, Text } from 'react-native';
import NeoBox from '../common/NeoBox';
import Panel from '../common/Panel';
import { Button, Choices } from '../common/Controls';
import { colors, statusColor } from '../../styles/theme';

function MemberCard({ member, onRemove, onRole, compact }) {
  return (
    <View style={styles.card}>
      <View style={[styles.avatar, { backgroundColor: colors[member.tone] || colors.peach }]}>
        <Text style={styles.emoji}>{member.avatar}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{member.name}</Text>
        <Text style={styles.sub}>{member.role} · {member.status}</Text>
        {!compact && member.active_quests != null && <Text style={styles.sub}>{member.active_quests} active work items</Text>}
        {!compact && !!member.email && <Text style={styles.sub}>{member.email}</Text>}
        {onRole && member.role !== 'owner' && <Choices label="Role" options={['admin', 'member', 'viewer']} value={member.role} onChange={role => onRole(member, role)} />}
        {onRemove && member.role !== 'owner' && <Button color={colors.cream} accessibilityLabel={'Remove ' + member.name} onPress={() => onRemove(member)}>Remove</Button>}
      </View>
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

export default function MembersPanel({ members, onAdd = undefined, onRemove = undefined, onRole = undefined, onManage = undefined }) {
  return (
    <Panel title="Guild members 🛡️" subtitle={`${members.length} heroes in your party`}
      actionLabel={onManage ? "Manage" : ""} onAction={onManage} action={onAdd ? <AddButton onPress={onAdd} /> : null}>
      <View style={styles.list}>
        {(onManage ? members.slice(0, 3) : members).map((m) => <MemberCard compact={!!onManage} key={m.id} member={m} onRemove={onRemove} onRole={onRole} />)}
      </View>
    </Panel>
  );
}
