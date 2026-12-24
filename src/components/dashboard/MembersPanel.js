import { MembersPanel as styles } from '../../styles/dashboard';
import React from 'react';
import { FlatList, Pressable, View, Text, useWindowDimensions } from 'react-native';
import NeoBox from '../common/NeoBox';
import Panel from '../common/Panel';
import { colors } from '../../styles/theme';

function MemberCard({ member, onRemove, onRole, compact, fontScale }) {
  const active = member.status === 'active';
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={[styles.identity, { flexBasis: 64 + 88 * fontScale }]}>
          <View style={styles.avatar}>
            <Text style={styles.emoji}>{member.avatar}</Text>
            {active && <View style={styles.status} />}
          </View>
          <View style={styles.info}>
            <Text style={styles.name}>{member.name}</Text>
            <Text style={styles.sub}>{[member.role, active ? 'Active' : member.status].filter(Boolean).join(' · ')}</Text>
          </View>
        </View>
        {!compact && member.active_quests != null && <View style={styles.workBadge}>
          <Text style={styles.workText}>{member.active_quests} active work {member.active_quests === 1 ? 'item' : 'items'}</Text>
        </View>}
      </View>
      {onRole && member.role !== 'owner' && <View style={styles.roleSection}>
        <Text style={styles.roleLabel}>Role</Text>
        <View style={styles.roles} accessibilityRole="radiogroup">
          {['admin', 'member', 'viewer'].map(role => <Pressable key={role}
            accessibilityRole="radio" accessibilityLabel={role + ' role for ' + member.name}
            accessibilityState={{ checked: member.role === role }} onPress={() => onRole(member, role)}
            style={({ pressed }) => [styles.role, { flexBasis: 64 * fontScale }, member.role === role && styles.selectedRole, pressed && { opacity: 0.75 }]}>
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

export default function MembersPanel({ members, refreshing = false, onRefresh = undefined, onAdd = undefined, onRemove = undefined, onRole = undefined, onManage = undefined }) {
  const { width, fontScale } = useWindowDimensions();
  const inlineAdd = width / fontScale >= 390;
  return (
    <Panel fill={!!onRefresh} title="Guild members 🛡️" subtitle={`${members.length} ${members.length === 1 ? 'hero' : 'heroes'} in your party`}
      actionLabel={onManage ? 'Manage' : ''} onAction={onManage} action={onAdd && inlineAdd ? <AddButton onPress={onAdd} /> : null}>
      {onRefresh ? <FlatList data={members} keyExtractor={member => member.id} contentContainerStyle={styles.list}
        refreshing={refreshing} onRefresh={onRefresh} initialNumToRender={5}
        ListHeaderComponent={onAdd && !inlineAdd ? <AddButton onPress={onAdd} /> : null}
        renderItem={({ item }) => <MemberCard compact={false} member={item} onRemove={onRemove} onRole={onRole} fontScale={fontScale} />} />
        : <View style={styles.list}>
        {onAdd && !inlineAdd && <AddButton onPress={onAdd} />}
        {(onManage ? members.slice(0, 3) : members).map(m => (
          <MemberCard compact={!!onManage} key={m.id} member={m} onRemove={onRemove} onRole={onRole} fontScale={fontScale} />
        ))}
      </View>}
    </Panel>
  );
}
