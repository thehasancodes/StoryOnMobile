import { useState } from 'react';
import { Modal, View, ScrollView, Text, KeyboardAvoidingView, Platform } from 'react-native';
import { AddMemberModal as styles } from '../styles/shell';
import { Button, Choices, Field } from './Controls';

export default function AddMemberModal({ visible, onClose, onSubmit }) {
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
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.backdrop} />
      <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll} contentContainerStyle={styles.sheet}>
        <Text style={styles.h2}>Add workspace member</Text>
        <Text style={styles.p}>Use the email of an existing account. No invitation email is sent in this preview.</Text>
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
