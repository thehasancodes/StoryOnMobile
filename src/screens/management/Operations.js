import { useState } from 'react';
import { Text } from 'react-native';
import { ui as s } from '../../styles/ui';
import { useWorkspace } from '../../workspace/Workspace';
import Panel from '../../components/common/Panel';
import { Button, Choices } from '../../components/common/Controls';

export function Notifications() {
  const { data: { notifications }, save } = useWorkspace();
  const [filter, select] = useState('All');
  const visible = notifications.filter(n => filter === 'All' || (filter === 'Mentions' ? n.icon === '💬' : !n.read));
  return <>
    <Choices options={['All', 'Unread', 'Mentions']} value={filter} onChange={select} />
    <Button onPress={() => save('notifications', { read: true }, '*')}>Mark all as read</Button>
    {!visible.length && <Text style={s.muted}>You’re all caught up.</Text>}
    {visible.map(n => <Panel key={n.id} title={n.icon + ' ' + n.title} subtitle={n.time}
      actionLabel={n.read ? '' : 'Mark read'} onAction={() => save('notifications', { read: true }, n.id)}>
      <Text style={s.body}>{n.text}</Text>
    </Panel>)}
  </>;
}
