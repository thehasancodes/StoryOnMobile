import { useState } from 'react';
import { Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Screen from '../../components/Screen';
import { Button, Choices, Field } from '../../components/Controls';
import { useWorkspace } from '../../Workspace';
import { back } from '../../navigation';
import { planningLinks } from '../../model';
import { datedResources } from '../../planningDates';
import { editorOptions, forms, initialEditorValues, prepareEditorValues } from '../../editor';
import { ui as s } from '../../styles/ui';
import { colors } from '../../styles/theme';

export default function Editor() {
  const params = useLocalSearchParams();
  const kind = String(params.kind);
  const { data, save } = useWorkspace();
  const allowed = Object.hasOwn(forms, kind);
  const record = allowed && data[kind].find(r => r.id === params.id);
  const projects = data.projects.filter(p => !p.archived || p.id === record?.project);
  const options = editorOptions(kind, data, projects);
  const [form, setForm] = useState(() => initialEditorValues(kind, record, params, projects));
  const [error, setError] = useState('');
  if (!allowed || (params.id && !record)) return <Screen title="Editor"><Text style={s.error}>Record unavailable.</Text></Screen>;
  const [name, fields] = forms[kind];

  async function submit() {
    const { values, error: validationError } = prepareEditorValues(kind, form, record, data);
    if (validationError) return setError(validationError);
    if (await save(kind, values, record?.id, 'Saved on this device.')) back();
  }

  return <Screen title={(record ? 'Edit ' : 'New ') + name}>
    {Object.values(planningLinks).includes(kind) && <Text style={s.muted}>Progress is calculated from linked work items.</Text>}
    {datedResources.includes(kind) && <>
      <Text style={s.muted}>Leave dates empty to keep this record unscheduled.</Text>
      {!!(record?.dates || record?.date) && <Text style={s.muted}>Previous date text: {record.dates || record.date}</Text>}
    </>}
    {Object.entries(fields).map(([key, label]) => {
      const change = v => setForm(current => ({ ...current, [key]: v }));
      return options[key] ? <Choices key={key} label={label} options={options[key]} value={form[key]} onChange={change} /> :
        <Field key={key} label={label} value={String(form[key] ?? '')} onChange={change}
          multiline={['description', 'preview'].includes(key)} keyboardType={['estimate', 'progress'].includes(key) ? 'numeric' : 'default'} />;
    })}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <Button onPress={submit}>Save {name}</Button>
    <Button onPress={back} color={colors.cream}>Cancel</Button>
  </Screen>;
}
