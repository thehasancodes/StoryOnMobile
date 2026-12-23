import { useState } from 'react';
import { Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Screen from '../../components/layout/Screen';
import { Button, Choices, Field, Toggle } from '../../components/common/Controls';
import { useWorkspace } from '../../workspace/Workspace';
import { back } from '../../navigation/navigation';
import { planningLinks } from '../../workspace/model';
import { datedResources } from '../../utils/planningDates';
import { editableFields, editorOptions, forms, initialEditorValues, prepareEditorValues } from '../../utils/editor';
import { ui as s } from '../../styles/ui';
import { colors } from '../../styles/theme';
import MarkdownEditor from '../../components/editor/MarkdownEditor';

export default function Editor() {
  const params = useLocalSearchParams();
  return <EditorForm key={JSON.stringify([params.entityType, params.id])} params={params} />;
}

function EditorForm({ params }) {
  const kind = String(params.entityType);
  const { data, save } = useWorkspace();
  const allowed = Object.hasOwn(forms, kind);
  const record = allowed && data[kind].find(r => r.id === params.id);
  const projects = data.projects.filter(p => !p.archived || p.id === record?.project);
  const [form, setForm] = useState(() => initialEditorValues(kind, record, params, projects));
  const options = editorOptions(kind, data, projects, form.project);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!allowed || (params.id && (!record || !editableFields(kind)))) return <Screen title="Editor"><Text style={s.error}>Record unavailable.</Text></Screen>;
  const [name, definition] = forms[kind];
  const fields = record ? editableFields(kind) : definition;

  async function submit() {
    if (busy) return;
    const { values, error: validationError } = prepareEditorValues(kind, form, record, data, fields);
    if (validationError) return setError(validationError);
    setBusy(true);
    try { if (await save(kind, values, record?.id, 'Saved.')) back(); }
    finally { setBusy(false); }
  }

  return <Screen title={(record ? 'Edit ' : 'New ') + name}>
    {Object.values(planningLinks).includes(kind) && <Text style={s.muted}>Progress is calculated from linked work items.</Text>}
    {!record && datedResources.includes(kind) && <Text style={s.muted}>Leave dates empty to keep this record unscheduled.</Text>}
    {kind === 'cycles' && record && !Object.hasOwn(record, 'goal') && <Text style={s.muted}>Leave Goal blank to keep its current value.</Text>}
    {Object.entries(fields).map(([key, label]) => {
      const change = value => setForm(current => ({
        ...current, [key]: value,
        ...(kind === 'items' && key === 'project' && current.project !== value && { cycleId: '', moduleId: '' }),
      }));
      if (kind === 'pages' && key === 'preview') return <MarkdownEditor key={key} value={form.preview} onChange={change} />;
      return options[key] ? <Choices key={key} label={label} options={options[key]} value={form[key]} onChange={change} /> :
        <Field key={key} label={label} value={String(form[key] ?? '')} onChange={change}
          multiline={['description', 'preview'].includes(key)} keyboardType={['estimate', 'progress'].includes(key) ? 'numeric' : 'default'} />;
    })}
    {kind === 'initiatives' && <>
      <Text style={s.muted}>Progress comes from work items in linked projects.</Text>
      {data.projects.map(project => <Toggle key={project.id} label={project.name} value={(form.projectIds || []).includes(project.id)}
        onChange={selected => setForm(current => ({ ...current, projectIds: selected ? [...(current.projectIds || []), project.id] :
          (current.projectIds || []).filter(id => id !== project.id) }))} />)}
    </>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <Button disabled={busy} onPress={submit}>{busy ? 'Saving...' : 'Save ' + name}</Button>
    <Button onPress={back} color={colors.cream}>Cancel</Button>
  </Screen>;
}
