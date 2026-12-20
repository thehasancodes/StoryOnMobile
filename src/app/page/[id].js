import { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useWorkspace } from '../../Workspace';
import { edit, openPage } from '../../navigation';
import Screen from '../../components/Screen';
import Markdown from '../../components/Markdown';
import { Button, Field, Tile } from '../../components/Controls';
import { ui as s } from '../../styles/ui';
import { uniqueId } from '../../ids';

export default function PagePreview() {
  const { id } = useLocalSearchParams();
  const { data, save } = useWorkspace();
  const [comment, setComment] = useState('');
  const page = data.pages.find(row => row.id === id);
  if (!page) return <Screen title="Page preview"><Text style={s.muted}>Page unavailable.</Text></Screen>;
  const comments = page.publicComments || [];
  async function addComment() {
    if (await save('pages', { publicComments: [...comments, { id: uniqueId(comments, 'comment-'), text: comment.trim(), at: new Date().toISOString() }] }, page.id)) setComment('');
  }
  return <Screen title="Page preview">
    <Text style={s.muted}>Local reader preview. This page is not hosted publicly.</Text>
    <Text style={s.title}>{page.title}</Text>
    <Button onPress={() => edit('pages', { id: page.id })}>Edit page</Button>
    {page.showNavigation !== false && <View style={s.wrap}>{data.pages.filter(row => row.published && row.id !== page.id).map(row =>
      <Button key={row.id} onPress={() => openPage(row.id)}>{row.title}</Button>)}</View>}
    <Markdown text={page.preview || ''} />
    {page.allowComments && <>
      <Text style={s.heading}>Preview comments</Text>
      {comments.map(row => <Tile key={row.id} title="Preview visitor" note={row.text} />)}
      <Field label="Comment" value={comment} onChange={setComment} multiline />
      <Button disabled={!comment.trim()} onPress={addComment}>Add local comment</Button>
    </>}
  </Screen>;
}
