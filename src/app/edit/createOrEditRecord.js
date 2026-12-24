import { useCallback, useMemo, useRef, useState } from 'react';
import { Text } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import Screen from '../../components/layout/Screen';
import { Button, Choices, Field, Toggle } from '../../components/common/Controls';
import { useWorkspace } from '../../workspace/Workspace';
import { back } from '../../navigation/navigation';
import { planningLinks } from '../../workspace/model';
import { datedResources } from '../../utils/planningDates';
import { editedValues, editableFields, editorOptions, forms, initialEditorValues, prepareEditorValues } from '../../utils/editor';
import { ui as s } from '../../styles/ui';
import { colors } from '../../styles/theme';
import MarkdownEditor from '../../components/editor/MarkdownEditor';

export default function CreateOrEditRecord() {
  const params = useLocalSearchParams();
  return <EditorForm key={JSON.stringify([params.entityType, params.id])} params={params} />;
}

function EditorForm({ params }) {
  const kind = String(params.entityType);
  const { data, save } = useWorkspace();
  const allowed = Object.hasOwn(forms, kind);
  const record = allowed && data[kind].find(r => r.id === params.id);
  const projects = useMemo(() => data.projects.filter(p => !p.archived || p.id === record?.project),
    [data.projects, record?.project]);
  const [form, setForm] = useState(() => initialEditorValues(kind, record, params, projects));
  const initial = useRef(form);
  const submitting = useRef(false);
  const focused = useRef(false);
  const saved = useRef(false);
  useFocusEffect(useCallback(() => {
    focused.current = true;
    if (saved.current) back();
    return () => { focused.current = false; };
  }, []));
  const editing = !!record;
  const options = useMemo(() => editorOptions(kind, data, projects, form.project, editing),
    [kind, data, projects, form.project, editing]);
  const selectedIds = useMemo(() => kind === 'initiatives' ? new Set(form.projectIds) : null, [kind, form.projectIds]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!allowed || (params.id && (!record || !editableFields(kind)))) return <Screen title="Editor"><Text style={s.error}>Record unavailable.</Text></Screen>;
  const [name, definition] = forms[kind];
  const fields = record ? editableFields(kind) : definition;

  async function submit() {
    if (submitting.current) return;
    const { values, error: validationError } = prepareEditorValues(kind, form, record, data, fields);
    if (validationError) return setError(validationError);
    const patch = record ? editedValues(initial.current, form, initialEditorValues(kind, record, params, projects), values) : values;
    if (!patch) return setError('This record changed elsewhere. Review the latest version before saving.');
    if (!Object.keys(patch).length) return back();
    submitting.current = true;
    setBusy(true);
    try {
      saved.current = await save(kind, patch, record?.id, 'Saved.');
      if (saved.current && focused.current) back();
    } finally {
      if (!saved.current) {
        submitting.current = false;
        setBusy(false);
      }
    }
  }

  return <Screen title={(record ? 'Edit ' : 'New ') + name}>
    {Object.values(planningLinks).includes(kind) && <Text style={s.muted}>Progress is calculated from linked work items.</Text>}
    {!record && datedResources.includes(kind) && <Text style={s.muted}>Leave dates empty to keep this record unscheduled.</Text>}
    {kind === 'cycles' && record && !Object.hasOwn(record, 'goal') && <Text style={s.muted}>Leave Goal blank to keep its current value.</Text>}
    {Object.entries(fields).map(([key, label]) => {
      const change = value => !submitting.current && setForm(current => ({
        ...current, [key]: value,
        ...(kind === 'items' && key === 'project' && current.project !== value && { cycleId: '', moduleId: '' }),
      }));
      if (kind === 'pages' && key === 'preview') return <MarkdownEditor key={key} value={form.preview} disabled={busy} onChange={change} />;
      return options[key] ? <Choices disabled={busy} key={key} label={label} options={options[key]} value={form[key]} onChange={change} /> :
        <Field editable={!busy} key={key} label={label} value={String(form[key] ?? '')} onChange={change}
          multiline={['description', 'preview'].includes(key)} keyboardType={['estimate', 'progress'].includes(key) ? 'numeric' : 'default'} />;
    })}
    {kind === 'initiatives' && <>
      <Text style={s.muted}>Progress comes from work items in linked projects.</Text>
      {data.projects.map(project => <Toggle key={project.id} label={project.name} value={selectedIds.has(project.id)}
        onChange={selected => !submitting.current && setForm(current => ({ ...current, projectIds: selected ? [...(current.projectIds || []), project.id] :
          (current.projectIds || []).filter(id => id !== project.id) }))} />)}
    </>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <Button disabled={busy} onPress={submit}>{busy ? 'Saving...' : 'Save ' + name}</Button>
    <Button disabled={busy} onPress={back} color={colors.cream}>Cancel</Button>
  </Screen>;
}
