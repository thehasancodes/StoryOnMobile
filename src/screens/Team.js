import { useState } from 'react';
import { Alert } from 'react-native';
import MembersPanel from '../components/MembersPanel';
import AddMemberModal from '../components/AddMemberModal';
import { useWorkspace } from '../Workspace';

export default function Team() {
  const [open, setOpen] = useState(false);
  const { data, save } = useWorkspace();
  async function add(member) {
    const names = ['Guildmaster', ...data.members.map(m => m.name)];
    if (names.some(n => n.toLowerCase() === member.name.toLowerCase())) {
      return Alert.alert('Name already in use', 'Use a distinct display name to keep assignments clear.');
    }
    const values = { ...member, status: 'Invited', online: false, avatar: '🧑‍🚀', tone: 'peach' };
    if (await save('members', values, null, member.name + ' added to the demo guild.')) setOpen(false);
  }
  return <>
    <MembersPanel members={data.members} onAdd={() => setOpen(true)} />
    {open && <AddMemberModal visible onClose={() => setOpen(false)} onSubmit={add} />}
  </>;
}
