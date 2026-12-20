import { AddMemberModal as styles } from '../styles/shell';
import React, { useState } from 'react';
import { Modal, View, ScrollView, Text, TextInput, Pressable, KeyboardAvoidingView, Platform } from 'react-native';

export default function AddMemberModal({ visible, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('Guild member');

  const submit = () => {
    if (!name.trim() || !role.trim()) return;
    onSubmit({ name: name.trim(), role: role.trim() });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll} contentContainerStyle={styles.sheet}>
          <Text style={styles.h2}>Add guild member 🛡️</Text>
          <Text style={styles.p}>Add a new hero to your demo guild list.</Text>

          <Text style={styles.label}>Name</Text>
          <TextInput accessibilityLabel="Name" value={name} onChangeText={setName} placeholder="Guild member's name"
            maxLength={60} style={styles.input} autoFocus returnKeyType="next" />

          <Text style={styles.label}>Role</Text>
          <TextInput accessibilityLabel="Role" value={role} onChangeText={setRole} maxLength={60} style={styles.input}
            returnKeyType="done" onSubmitEditing={submit} />

          <View style={styles.actions}>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.btn}><Text style={styles.btnText}>Cancel</Text></Pressable>
            <Pressable accessibilityRole="button" disabled={!name.trim() || !role.trim()} onPress={submit} style={[styles.btn, styles.primary]}>
              <Text style={styles.btnText}>Add member</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
