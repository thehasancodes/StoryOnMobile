import { useState } from 'react';
import { Alert, Modal, View, ScrollView, Text, KeyboardAvoidingView, Platform } from 'react-native';
import { AddMemberModal as styles } from '../../styles/shell';
import { Button, Choices, Field } from '../../components/common/Controls';
import MembersPanel from '../../components/dashboard/MembersPanel';
import { useWorkspace } from '../../workspace/Workspace';
import { ui as s } from '../../styles/ui';

export default function Team({ windowMembers }) {
  const [open, setOpen] = useState(false);
  const { data, save, remove, canManage, refreshing, refresh } = useWorkspace();
  async function add(member) {
    if (data.members.some(existing => existing.email?.toLowerCase() === member.email.toLowerCase())) {
      Alert.alert('Already a member', 'This email is already in your workspace.'); return false;
    }
    const success = await save('members', member, null, 'Member added.');
    if (success) setOpen(false);
    return success;
  }
  function removeMember(member) {
    Alert.alert('Remove member?', 'Remove ' + member.name + ' from this workspace?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => remove('members', member.id) },
    ]);
  }
  return <View style={windowMembers && [s.flex, s.content]}>
    {canManage && <Text style={s.muted}>Add a registered StoryOn account by email.</Text>}
    <MembersPanel members={data.members} refreshing={refreshing} onRefresh={windowMembers ? () => refresh('Team') : undefined} onAdd={canManage ? () => setOpen(true) : undefined}
      onRemove={canManage ? removeMember : undefined}
      onRole={canManage ? (member, role) => {
        if (member.role !== role) save('members', { role }, member.id, 'Role updated.');
      } : undefined} />
    {canManage && open && <AddMemberModal onClose={() => setOpen(false)} onSubmit={add} />}
  </View>;
}

function AddMemberModal({ onClose, onSubmit }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [busy, setBusy] = useState(false);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  async function submit() {
    if (!valid || busy) return;
    setBusy(true);
    try { await onSubmit({ email: email.trim().toLowerCase(), role }); }
    finally { setBusy(false); }
  }
  return <Modal visible transparent animationType="slide" onRequestClose={() => { if (!busy) onClose(); }}>
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.backdrop} />
      <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll} contentContainerStyle={styles.sheet}>
        <Text style={styles.h2}>Add workspace member</Text>
        <Text style={styles.p}>Use the email of an existing account. They will get access immediately.</Text>
        <Field label="Account email" value={email} onChange={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <Choices label="Role" value={role} options={['member', 'viewer', 'admin']} onChange={setRole} disabled={busy} />
        <View style={styles.actions}>
          <Button disabled={busy} onPress={onClose}>Cancel</Button>
          <Button disabled={!valid || busy} onPress={submit}>{busy ? 'Adding...' : 'Add member'}</Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </Modal>;
}
