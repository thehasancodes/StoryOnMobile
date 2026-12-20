import { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { getDocumentAsync } from 'expo-document-picker';
import { useWorkspace } from '../../Workspace';
import { edit, openItem } from '../../navigation';
import { statuses } from '../../data';
import { planningLinks, transition } from '../../model';
import Screen from '../../components/Screen';
import Panel from '../../components/Panel';
import { Button, Choices, Field, Tile, Toggle } from '../../components/Controls';
import { ui as s } from '../../styles/ui';

export default function Item() {
  const { id } = useLocalSearchParams();
  const { data, save, notify } = useWorkspace();
  const [tab, setTab] = useState('Overview');
  const [draft, setDraft] = useState('');
  const item = data.items.find(i => i.id === id);
  if (!item) return <Screen title="Work item"><Text style={s.muted}>Work item unavailable.</Text></Screen>;
  const { files, subtasks, comments, relations } = item;
  const update = values => save('items', values, id);
  const discussion = tab === 'Discussion';

  async function add() {
    const text = draft.trim();
    if (!text) return;
    const change = discussion ? { comments: [...comments, { text, at: new Date().toLocaleString() }] }
      : { subtasks: [...subtasks, { title: text, done: false }] };
    if (await update(change)) setDraft('');
  }
  async function attach() {
    try {
      const result = await getDocumentAsync({ multiple: true, copyToCacheDirectory: false });
      if (!result.canceled) await update({ files: [...new Set([...files, ...result.assets.map(a => a.name)])] });
    } catch { notify('Could not select a file. Try again.'); }
  }

  return <Screen title={item.id}>
    <Text style={s.tag}>{item.type} · {item.priority} priority · {item.estimate} points</Text>
    <Text style={s.title}>{item.title}</Text>
    <Choices label="Move through workflow" options={statuses} value={item.status}
      onChange={status => { if (status !== item.status) update(transition(item, status)); }} />
    <Choices options={['Overview', 'Discussion', 'Relations']} value={tab} onChange={v => { setTab(v); setDraft(''); }} />
    {tab === 'Overview' && <>
      <Panel title={data.projects.find(p => p.id === item.project)?.name} actionLabel="Edit"
        onAction={() => edit('items', { id })}>
        <View style={s.space}>
          <Text style={s.body}>{item.description || 'No description yet.'}</Text>
          {Object.entries(planningLinks).map(([field, collection]) => <Text key={field} style={s.muted}>
            {collection.slice(0, -1)}: {data[collection].find(row => row.id === item[field])?.name || 'Unassigned'}
          </Text>)}
          <Text style={s.muted}>{item.assignee} · {item.due || 'No deadline'}</Text>
          {!!item.labels.length && <Text style={s.label}>{item.labels.join(' · ')}</Text>}
        </View>
      </Panel>
      <Panel title="Attachments" subtitle="Demo saves file names only. Files stay on your device."
        actionLabel="＋ Browse" onAction={attach}>
        {files.map(name => <View key={name} style={s.between}><Text style={s.body}>{name}</Text>
          <Button onPress={() => update({ files: files.filter(file => file !== name) })}>Remove attachment</Button></View>)}
      </Panel>
      <Text style={s.heading}>Subtasks · {subtasks.filter(t => t.done).length}/{subtasks.length}</Text>
      {subtasks.map((t, i) => <View key={i} style={s.space}><Toggle label={t.title} value={t.done}
        onChange={done => update({ subtasks: subtasks.map((row, n) => i === n ? { ...row, done } : row) })} />
        <Button onPress={() => update({ subtasks: subtasks.filter((_, n) => n !== i) })}>Delete subtask</Button></View>)}
    </>}
    {discussion && <>
      {!comments.length && <Text style={s.muted}>No comments yet. Start the conversation.</Text>}
      {comments.map((c, i) => <Tile key={i} title={'You · ' + c.at} note={c.text} />)}
    </>}
    {tab === 'Relations' ? <>
      {relations.map(key => <View key={key} style={s.space}><Tile title={data.items.find(i => i.id === key)?.title} note={'Related · ' + key}
        onPress={() => openItem(key)} /><Button onPress={() => update({ relations: relations.filter(value => value !== key) })}>Unlink item</Button></View>)}
      <Choices label="Link another work item" options={data.items.filter(i => i.id !== id && !relations.includes(i.id)).map(i => [i.id, i.id + ' · ' + i.title])}
        value={null} onChange={key => update({ relations: [...relations, key] })} />
    </> : <>
      <Field label={discussion ? 'Write a comment' : 'Add a subtask'} multiline={discussion} value={draft} onChange={setDraft} />
      <Button disabled={!draft.trim()} onPress={add}>{discussion ? 'Comment' : 'Add subtask'}</Button>
    </>}
  </Screen>;
}
