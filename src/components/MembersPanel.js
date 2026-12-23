import { MembersPanel as styles } from '../styles/dashboard';
import React from 'react';
import { Pressable, View, Text } from 'react-native';
import NeoBox from './NeoBox';
import Panel from './Panel';
import { colors } from '../styles/theme';

const roleOptions = ['admin', 'member', 'viewer'];

function MemberCard({ member, onRemove, onRole }) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={[styles.avatar, { backgroundColor: colors[member.tone] || colors.peach }]}>
          <Text style={styles.emoji}>{member.avatar}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>{member.name}</Text>
          <Text style={styles.sub} numberOfLines={1}>{member.role} · {member.online ? 'Active now' : member.status}</Text>
        </View>
        {onRemove && member.role !== 'owner' && (
          <NeoBox offset={1} radius={9} borderWidth={1.3} backgroundColor={colors.cream}
            onPress={() => onRemove(member)} contentStyle={styles.removeButton}>
            <Text style={styles.removeText}>♧ Remove</Text>
          </NeoBox>
        )}
      </View>
      {!!onRole && member.role !== 'owner' && (
        <View style={styles.roles} accessibilityRole="radiogroup">
          {roleOptions.map(role => (
            <Pressable key={role} accessibilityRole="radio" accessibilityState={{ selected: member.role === role }}
              onPress={() => onRole(member, role)} style={[styles.role, member.role === role && styles.selectedRole]}>
              <Text style={[styles.roleText, member.role === role && styles.selectedRoleText]}>
                {role[0].toUpperCase() + role.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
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
