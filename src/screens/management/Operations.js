import { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { ui as s } from '../../styles/ui';
import { useWorkspace } from '../../workspace/Workspace';
import NeoBox from '../../components/common/NeoBox';
import { Panel as styles } from '../../styles/shell';
import { Button, Choices } from '../../components/common/Controls';

export function Notifications() {
  const { data: { notifications }, save, refreshing, refresh } = useWorkspace();
  const [filter, select] = useState('All');
  const visible = useMemo(() => filter === 'All' ? notifications
    : notifications.filter(n => filter === 'Mentions' ? n.icon === '💬' : !n.read), [notifications, filter]);
  return <FlatList data={visible} keyExtractor={n => n.id} initialNumToRender={6}
    refreshing={refreshing} onRefresh={() => refresh('Notifications')} contentContainerStyle={s.content}
    ListHeaderComponent={<View style={s.space}>
      <Choices options={['All', 'Unread', 'Mentions']} value={filter} onChange={select} />
      <Button onPress={() => save('notifications', { read: true }, '*')}>Mark all as read</Button>
    </View>}
    ListEmptyComponent={<Text style={s.muted}>You’re all caught up.</Text>}
    renderItem={({ item: n }) => <NeoBox contentStyle={[styles.panel, s.tight]}
      onPress={n.read ? undefined : () => save('notifications', { read: true }, n.id)}>
      <View style={s.between}>
        <Text style={styles.title}>{n.icon} {n.title}</Text>
        {!n.read && <Text style={styles.link}>Mark read</Text>}
      </View>
      <Text style={s.muted}>{n.time}</Text>
      <Text style={s.body}>{n.text}</Text>
    </NeoBox>} />;
}
