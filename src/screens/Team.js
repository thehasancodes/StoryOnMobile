import { useState } from 'react';
import { Alert, Text } from 'react-native';
import MembersPanel from '../components/MembersPanel';
import AddMemberModal from '../components/AddMemberModal';
import { useWorkspace } from '../Workspace';
import { ui as s } from '../styles/ui';

export default function Team() {
  const [open, setOpen] = useState(false);
  const { data, save, remove, remote } = useWorkspace();
  async function add(member) {
    if (data.members.some(existing => existing.email?.toLowerCase() === member.email.toLowerCase())) {
      Alert.alert('Already a member', 'This email is already in your workspace.'); return false;
    }
    const values = { ...member, name: member.email.split('@')[0], status: 'Active', online: true, avatar: '\u2726', tone: 'mint' };
    const success = await save('members', values, null, 'Member added to the local preview.');
    if (success) setOpen(false);
    return success;
  }
  function removeMember(member) {
    Alert.alert('Remove member?', 'Remove ' + member.name + ' from this workspace?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => remove('members', member.id) },
    ]);
  }
  return <>
    <Text style={s.muted}>{remote ? 'Add a registered StoryOn account by email.' : 'Add an existing account by email. Account lookup will be connected with the backend.'}</Text>
    <MembersPanel members={data.members} onAdd={() => setOpen(true)} onRemove={removeMember}
      onRole={(member, role) => save('members', { role }, member.id, 'Role updated.')} />
    {open && <AddMemberModal visible onClose={() => setOpen(false)} onSubmit={add} />}
  </>;
}
