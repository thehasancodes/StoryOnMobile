import React, { useState, useEffect } from 'react';
import { Modal, View, Text, TextInput, Pressable, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme';

export default function AddMemberModal({ visible, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('Guild member');

  useEffect(() => {
    if (visible) { setName(''); setRole('Guild member'); }
  }, [visible]);

  const submit = () => {
    if (!name.trim() || !role.trim()) return;
    onSubmit({ name: name.trim(), role: role.trim() });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <Text style={styles.h2}>Add guild member 🛡️</Text>
          <Text style={styles.p}>Add a new hero to your demo guild list.</Text>

          <Text style={styles.label}>Name</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Guild member's name"
            maxLength={60} style={styles.input} autoFocus returnKeyType="next" />

          <Text style={styles.label}>Role</Text>
          <TextInput value={role} onChangeText={setRole} maxLength={60} style={styles.input}
            returnKeyType="done" onSubmitEditing={submit} />

          <View style={styles.actions}>
            <Pressable onPress={onClose} style={styles.btn}><Text style={styles.btnText}>Cancel</Text></Pressable>
            <Pressable onPress={submit} style={[styles.btn, { backgroundColor: colors.gold }]}>
              <Text style={styles.btnText}>Add member</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#1a142377' },
  sheet: { backgroundColor: colors.paper, borderWidth: 2.5, borderColor: colors.ink, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 19, paddingBottom: 30 },
  h2: { fontFamily: fonts.title, fontSize: 21, color: colors.ink, marginBottom: 6 },
  p: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginBottom: 16 },
  label: { fontFamily: fonts.semi, fontSize: 13, color: colors.ink, marginBottom: 6 },
  input: { borderWidth: 2, borderColor: colors.ink, borderRadius: 10, backgroundColor: '#fff', padding: 11, marginBottom: 13, fontFamily: fonts.regular, fontSize: 14, color: colors.ink },
  actions: { flexDirection: 'row', gap: 10, marginTop: 3 },
  btn: { flex: 1, alignItems: 'center', padding: 11, borderWidth: 2, borderColor: colors.ink, borderRadius: 10, backgroundColor: '#fff' },
  btnText: { fontFamily: fonts.semi, fontSize: 14, color: colors.ink },
});
