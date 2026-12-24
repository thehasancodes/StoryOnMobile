import { useState } from 'react';
import { View } from 'react-native';
import { Button, Field } from '../common/Controls';
import { formatMarkdown } from '../../utils/markdown';
import { ui as s } from '../../styles/ui';
import Markdown from './Markdown';

export default function MarkdownEditor({ value, onChange, disabled = false }) {
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [preview, setPreview] = useState(false);
  function format(action) {
    const result = formatMarkdown(value || '', selection, action);
    onChange(result.text); setSelection(result.selection);
  }
  return <View style={s.space}>
    <View style={s.wrap}>{['Bold', 'Italic', 'Heading', 'List', 'Quote', 'Code', 'Link'].map(action =>
      <Button disabled={disabled} key={action} onPress={() => format(action)}>{action}</Button>)}</View>
    <Field editable={!disabled} label="Page content · Markdown" value={value || ''} onChange={onChange} multiline selection={selection}
      onSelectionChange={event => setSelection(event.nativeEvent.selection)} />
    <Button onPress={() => setPreview(!preview)}>{preview ? 'Hide preview' : 'Preview Markdown'}</Button>
    {preview && <Markdown text={value || ''} />}
  </View>;
}
