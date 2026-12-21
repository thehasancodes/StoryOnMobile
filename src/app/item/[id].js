import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useWorkspace } from '../../Workspace';
import { back, edit, openItem } from '../../navigation';
import { statuses } from '../../data';
import { planningLinks, transition } from '../../model';
import Screen from '../../components/Screen';
import Panel from '../../components/Panel';
import { Button, Choices, Field, Tile, Toggle } from '../../components/Controls';
import { ui as s } from '../../styles/ui';

export default function Item() {
  const { id } = useLocalSearchParams();
  return <ItemDetail key={String(id)} id={id} />;
}

function ItemDetail({ id }) {
  const { data, save, remove, user, loadItemDetails, remote } = useWorkspace();
  const [detailState, setDetailState] = useState(remote ? 'loading' : 'ready');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!remote) return;
    let active = true;
    loadItemDetails(id).then(() => { if (active) setDetailState('ready'); })
      .catch(() => { if (active) setDetailState('failed'); });
    return () => { active = false; };
  }, [id, remote, loadItemDetails, attempt]);
  const [tab, setTab] = useState('Overview');
  const [draft, setDraft] = useState('');
  const item = data.items.find(i => i.id === id);
  const [description, setDescription] = useState(item?.description || '');
  if (detailState !== 'ready') return <Screen title="Work item"><Text style={s.muted}>{detailState === 'loading' ? 'Loading discussion and subtasks...' : 'Could not load this work item.'}</Text>
    {detailState === 'failed' && <Button onPress={() => { setDetailState('loading'); setAttempt(value => value + 1); }}>Retry</Button>}</Screen>;
  if (!item) return <Screen title="Work item"><Text style={s.muted}>Work item unavailable.</Text></Screen>;
  const { subtasks, comments } = item;
  const update = values => save('items', values, id);
  const discussion = tab === 'Discussion';

  async function add() {
    const text = draft.trim();
    if (!text) return;
    const change = discussion ? { comments: [...comments, { text, author: user?.display_name || 'Guildmaster', at: new Date().toLocaleString() }] }
      : { subtasks: [...subtasks, { title: text, done: false }] };
    if (await update(change)) setDraft('');
  }
  function deleteItem() {
    Alert.alert('Delete work item?', 'Delete ' + item.id + '? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { if (await remove('items', id)) back(); } },
    ]);
  }

  return <Screen title={item.id}>
    <Text style={s.tag}>{item.type} · {item.priority} priority · {item.estimate} points</Text>
    <Text style={s.title}>{item.title}</Text>
    <Button onPress={() => edit('items', { id })}>Edit work item</Button>
    <Choices label="Move through workflow" options={statuses} value={item.status}
      onChange={status => { if (status !== item.status) update(transition(item, status)); }} />
    <Choices options={['Overview', 'Discussion', 'Relations']} value={tab} onChange={v => { setTab(v); setDraft(''); }} />
    {tab === 'Overview' && <>
      <Panel title={data.projects.find(p => p.id === item.project)?.name}>
        <View style={s.space}>
          <Field label="Description" value={description} onChange={setDescription} multiline />
          <Button onPress={() => update({ description: description.trim() })}>Save description</Button>
          {Object.entries(planningLinks).map(([field, collection]) => <Text key={field} style={s.muted}>
            {collection.slice(0, -1)}: {data[collection].find(row => row.id === item[field])?.name || 'Unassigned'}
          </Text>)}
          <Text style={s.muted}>{item.assignee} · {item.due || 'No deadline'}</Text>
          {!!item.labels.length && <Text style={s.label}>{item.labels.join(' · ')}</Text>}
        </View>
      </Panel>
      <Text style={s.heading}>Subtasks · {subtasks.filter(t => t.done).length}/{subtasks.length}</Text>
      {subtasks.map((t, i) => <View key={i} style={s.space}><Toggle label={t.title} value={t.done}
        onChange={done => update({ subtasks: subtasks.map((row, n) => i === n ? { ...row, done } : row) })} />
      </View>)}
    </>}
    {discussion && <>
      {!comments.length && <Text style={s.muted}>No comments yet. Start the conversation.</Text>}
      {comments.map((c, i) => <Tile key={i} title={(c.author || 'You') + ' - ' + c.at} note={c.text} />)}
    </>}
    {tab === 'Relations' ? <>
      {data.items.filter(candidate => candidate.id !== id).slice(0, 3).map(candidate =>
        <Tile key={candidate.id} title={candidate.title} note={candidate.id + ' - Same workspace'} onPress={() => openItem(candidate.id)} />)}
      {data.items.length < 2 && <Text style={s.muted}>No related work items yet.</Text>}
    </> : <>
      <Field label={discussion ? 'Write a comment' : 'Add a subtask'} multiline={discussion} value={draft} onChange={setDraft} />
      <Button disabled={!draft.trim()} onPress={add}>{discussion ? 'Comment' : 'Add subtask'}</Button>
    </>}
    <Button onPress={deleteItem}>Delete work item</Button>
  </Screen>;
}
