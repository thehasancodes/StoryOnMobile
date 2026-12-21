import { Alert, Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useWorkspace } from '../../Workspace';
import { back, edit } from '../../navigation';
import Screen from '../../components/Screen';
import Markdown from '../../components/Markdown';
import { Button } from '../../components/Controls';
import { ui as s } from '../../styles/ui';

export default function Page() {
  const { id } = useLocalSearchParams();
  const { data, remove } = useWorkspace();
  const page = data.pages.find(row => row.id === id);
  if (!page) return <Screen title="Page"><Text style={s.muted}>Page unavailable.</Text></Screen>;
  return <Screen title="Page">
    <Text style={s.title}>{page.title}</Text>
    <Text style={s.muted}>{page.category} - {page.author}</Text>
    <Button onPress={() => edit('pages', { id: page.id })}>Edit page</Button>
    <Markdown text={page.preview || ''} />
    <Button onPress={() => Alert.alert('Delete page?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { if (await remove('pages', id)) back(); } },
    ])}>Delete page</Button>
  </Screen>;
}
