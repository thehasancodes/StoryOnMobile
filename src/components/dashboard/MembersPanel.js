import { MembersPanel as styles } from '../../styles/dashboard';
import React from 'react';
import { Pressable, View, Text } from 'react-native';
import NeoBox from '../common/NeoBox';
import Panel from '../common/Panel';
import { colors, statusColor } from '../../styles/theme';

function MemberCard({ member, onRemove, onRole, compact }) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
      <View style={[styles.avatar, { backgroundColor: colors[member.tone] || colors.peach }]}>
        <Text style={styles.emoji}>{member.avatar}</Text>
        <View accessibilityLabel={member.status} style={[styles.status, { backgroundColor: member.online ? colors.green : statusColor[member.status] || colors.muted }]} />
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{member.name}</Text>
        <Text style={styles.sub}>{member.role} · {member.status}</Text>
      </View>
      {!compact && member.active_quests != null && <View style={styles.workBadge}><Text style={styles.workText}>{member.active_quests} active work items</Text></View>}
      </View>
      {onRole && member.role !== 'owner' && <View style={styles.roleSection}>
        <Text style={styles.roleLabel}>Role</Text>
        <View style={styles.roles} accessibilityRole="radiogroup">
          {['admin', 'member', 'viewer'].map(role => <Pressable key={role}
            accessibilityRole="radio" accessibilityLabel={role + ' role for ' + member.name}
            accessibilityState={{ selected: member.role === role }} onPress={() => onRole(member, role)}
            style={({ pressed }) => [styles.role, member.role === role && styles.selectedRole, pressed && { opacity: 0.75 }]}>
            <Text style={styles.roleText}>{role}</Text>
          </Pressable>)}
        </View>
      </View>}
      {onRemove && member.role !== 'owner' && <NeoBox offset={2} radius={12} borderWidth={2}
        backgroundColor={colors.white} accessibilityLabel={'Remove ' + member.name}
        onPress={() => onRemove(member)} contentStyle={styles.removeButton}>
        <Text style={styles.removeText}>Remove</Text>
      </NeoBox>}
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
