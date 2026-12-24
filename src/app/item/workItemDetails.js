import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useWorkspace } from '../../workspace/Workspace';
import { back, edit, openItem } from '../../navigation/navigation';
import { firstMatching, statuses, planningLinks, transition } from '../../workspace/model';
import Screen from '../../components/layout/Screen';
import DeleteButton from '../../components/common/DeleteButton';
import Panel from '../../components/common/Panel';
import { Button, Choices, Field, Tile, Toggle } from '../../components/common/Controls';
import { ui as s } from '../../styles/ui';

export default function WorkItemDetails() {
  const { itemId } = useLocalSearchParams();
  return <ItemDetail key={String(itemId)} id={itemId} />;
}

function ItemDetail({ id }) {
  const { data, save, loadItemDetails, retainDetails, remote } = useWorkspace();
  const [detailState, setDetailState] = useState(remote ? 'loading' : 'ready');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => remote ? retainDetails(id) : undefined, [remote, retainDetails, id]);
  useEffect(() => {
    if (!remote) return;
    let active = true;
    loadItemDetails(id).then(() => { if (active) setDetailState('ready'); })
      .catch(() => { if (active) setDetailState('failed'); });
    return () => { active = false; };
  }, [id, remote, loadItemDetails, attempt]);
  const [tab, setTab] = useState('Overview');
  const [drafts, setDrafts] = useState({ Overview: '', Discussion: '' });
  const draft = drafts[tab] || '';
  const revision = useRef({ Overview: 0, Discussion: 0 });
  const [description, setDescription] = useState(null);
  const item = data.items.find(i => i.id === id);
  const pending = useRef(false);
  const completed = useMemo(() => item?.subtasks.reduce((n, row) => n + Number(row.done), 0), [item?.subtasks]);
  if (detailState !== 'ready') return <Screen title="Work item"><Text style={s.muted}>{detailState === 'loading' ? 'Loading discussion and subtasks...' : 'Could not load this work item.'}</Text>
    {detailState === 'failed' && <Button onPress={() => { setDetailState('loading'); setAttempt(value => value + 1); }}>Retry</Button>}</Screen>;
  if (!item) return <Screen title="Work item"><Text style={s.muted}>Work item unavailable.</Text></Screen>;
  const { subtasks, comments } = item;
  async function update(values) {
    if (pending.current) return false;
    pending.current = true;
    try { return await save('items', values, id); }
    finally { pending.current = false; }
  }
  const discussion = tab === 'Discussion';

  async function add() {
    const text = draft.trim();
    if (!text) return;
    const submitted = revision.current[tab];
    const change = discussion ? { comments: [...comments, { text }] }
      : { subtasks: [...subtasks, { title: text, done: false }] };
    if (await update(change) && submitted === revision.current[tab]) {
      setDrafts(current => ({ ...current, [tab]: '' }));
    }
  }
  async function saveDescription() {
    if (!description) return;
    if (description.base !== (item.description || '')) {
      return Alert.alert('Description changed', 'Your draft is still here. Review the latest version before saving.', [
        { text: 'Keep draft' }, { text: 'Load latest', onPress: () => setDescription(null) },
      ]);
    }
    const submitted = description.text.trim();
    if (await update({ description: submitted })) {
      // Keep edits typed during this save, based on the value we just submitted.
      setDescription(current => !current || current === description ? null : { ...current, base: submitted });
    }
  }

  const header = <View style={s.space}>
    <Text style={s.tag}>{item.type} · {item.priority} priority · {item.estimate ?? '—'} points</Text>
    <Text style={s.title}>{item.title}</Text>
    <Button onPress={() => edit('items', { id })}>Edit work item</Button>
    <Choices label="Move through workflow" options={statuses} value={item.status}
      onChange={status => { if (status !== item.status) update(transition(item, status)); }} />
    <Choices options={['Overview', ['Discussion', comments.length ? 'Discussion (' + comments.length + ')' : 'Discussion'], 'Relations']} value={tab} onChange={setTab} />
    {tab === 'Overview' && <>
      <Panel title={data.projects.find(p => p.id === item.project)?.name}>
        <View style={s.space}>
          <Field label="Description" value={description?.text ?? item.description ?? ''} multiline
          onChange={text => setDescription(current => ({ text, base: current?.base ?? item.description ?? '' }))} />
          <Button disabled={!description} onPress={saveDescription}>Save description</Button>
          {Object.entries(planningLinks).filter(([field]) => Object.hasOwn(item, field)).map(([field, collection]) => <Text key={field} style={s.muted}>
            {collection.slice(0, -1)}: {data[collection].find(row => row.id === item[field])?.name || 'Unassigned'}
          </Text>)}
          <Text style={s.muted}>{item.assignee} · {item.due || 'No deadline'}</Text>
          {!!item.labels.length && <Text style={s.label}>{item.labels.join(' · ')}</Text>}
        </View>
      </Panel>
      <Text style={s.heading}>Subtasks · {completed}/{subtasks.length}</Text>
      {subtasks.length >= 500 && <Text style={s.muted}>Only the first 500 subtasks and recent additions may be shown.</Text>}
      {!subtasks.length && <Text style={s.muted}>No subtasks yet.</Text>}
    </>}
    {discussion && comments.length >= 500 && <Text style={s.muted}>Only the first 500 comments and recent additions may be shown.</Text>}
    {discussion && !comments.length && <Text style={s.muted}>No comments yet. Start the conversation.</Text>}
  </View>;
  const footer = <View style={s.space}>
    {tab === 'Relations' ? <>
      {firstMatching(data.items, 3, candidate => candidate.id !== id).map(candidate =>
        <Tile key={candidate.id} title={candidate.title} note={candidate.id + ' · ' + candidate.status + ' · Same workspace'} onPress={() => openItem(candidate.id)} />)}
      {data.items.length < 2 && <Text style={s.muted}>No related work items yet.</Text>}
    </> : <>
      <Field label={discussion ? 'Write a comment' : 'Add a subtask'} multiline={discussion} value={draft} onChange={text => {
        revision.current[tab]++;
        setDrafts(current => ({ ...current, [tab]: text }));
      }} />
      <Button disabled={!draft.trim()} onPress={add}>{discussion ? 'Comment' : 'Add subtask'}</Button>
    </>}
    <DeleteButton resource="items" record={item} onDeleted={back} />
  </View>;
  return <Screen title={item.id} scroll={false}>
    <FlatList data={discussion ? comments : tab === 'Overview' ? subtasks : []}
      keyExtractor={row => tab + ':' + row.id} initialNumToRender={8}
      contentContainerStyle={s.content} keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header} ListFooterComponent={footer}
      renderItem={({ item: row }) => discussion
        ? <Tile title={(row.author || 'You') + ' - ' + row.at} note={row.text} />
        : <Toggle label={row.title} value={row.done}
          onChange={done => update({ subtasks: subtasks.map(t => t.id === row.id ? { ...t, done } : t) })} />} />
  </Screen>;
}
