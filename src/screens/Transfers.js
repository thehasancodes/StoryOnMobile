import { useState } from 'react';
import { Text, View } from 'react-native';
import { useWorkspace } from '../Workspace';
import { reviewImport } from '../transfers';
import { shareExport } from '../services/shareExport';
import { Button, Choices, Tile } from '../components/Controls';
import Panel from '../components/Panel';
import { ui as s } from '../styles/ui';

export function Transfers() {
  const { data, save, notify } = useWorkspace();
  const [step, setStep] = useState(0);
  const [source, setSource] = useState('CSV');
  const [project, setProject] = useState('');
  const [busy, setBusy] = useState(false);
  const [mapping, setMapping] = useState({ Summary: 'Title', 'Issue type': 'Type', Status: 'State', 'Story points': 'Estimate', Labels: 'Labels' });
  const review = reviewImport(mapping);
  async function finish() {
    const saved = await save('transfers', {
      kind: 'Import preview', source, mapping, count: review.items,
      status: 'Validated sample only', at: new Date().toISOString(),
    });
    if (saved) setStep(0);
  }
  async function exportFile(format) {
    if (busy) return;
    setBusy(true);
    try {
      const count = await shareExport(data, format, project);
      await save('transfers', { kind: 'Export', format, projectId: project, count, status: 'Share sheet opened; delivery unconfirmed', at: new Date().toISOString() });
      notify('Export prepared. The share sheet does not confirm delivery.');
    } catch (error) {
      await save('transfers', { kind: 'Export', format, projectId: project, count: 0, status: 'Failed', at: new Date().toISOString() });
      notify(error.message || 'Export failed. Try again.');
    } finally {
      setBusy(false);
    }
  }
  return <>
    {step === 0 ? <>
      <Button onPress={() => setStep(1)}>Start import preview</Button>
      <Choices label="Export scope" options={[['', 'All projects'], ...data.projects.map(row => [row.id, row.name])]} value={project} onChange={setProject} />
      <View style={s.wrap}>{['JSON', 'CSV', 'Excel'].map(format => <Button key={format} disabled={busy} onPress={() => exportFile(format)}>
        {format === 'Excel' ? 'Excel (.xml)' : format} export
      </Button>)}</View>
      <Text style={s.muted}>Excel export uses the Excel XML spreadsheet format. Files contain actual local work items.</Text>
    </> : <>
      <Text style={s.heading}>{step === 1 ? 'Choose source and map fields' : 'Review sample import'}</Text>
      <Text style={s.muted}>Preview only. Three built-in sample rows are used for every source; no external data is fetched or imported.</Text>
      {step === 1 ? (
        <ImportMapping source={source} onSourceChange={setSource} mapping={mapping} onMappingChange={setMapping}
          errors={review.errors} onReview={() => setStep(2)} />
      ) : <ImportReview review={review} onFinish={finish} />}
      <Button onPress={() => setStep(Math.max(0, step - 1))}>Back</Button>
    </>}
    <TransferHistory rows={data.transfers} />
  </>;
}

function TransferHistory({ rows }) {
  return <Panel title="Transfer history">
    <View style={s.space}>
      {!rows.length && <Text style={s.muted}>No transfers recorded.</Text>}
      {rows.map(row => <Tile key={row.id} title={`${row.kind} · ${row.source || row.format || ''}`}
        note={`${row.count} items · ${row.status} · ${new Date(row.at).toLocaleString()}`} />)}
    </View>
  </Panel>;
}

function ImportMapping({ source, onSourceChange, mapping, onMappingChange, errors, onReview }) {
  return <>
    <Choices label="Source" options={['Jira', 'Linear', 'Asana', 'CSV']} value={source} onChange={onSourceChange} />
    {Object.entries(mapping).map(([field, value]) => <Choices key={field} label={field} value={value}
      options={['Title', 'Type', 'State', 'Estimate', 'Labels', 'Ignore']} onChange={target => onMappingChange(current => ({ ...current, [field]: target }))} />)}
    {errors.map(error => <Text key={error} style={s.error}>{error}</Text>)}
    <Button disabled={!!errors.length} onPress={onReview}>Review mapping</Button>
  </>;
}

function ImportReview({ review, onFinish }) {
  return <>
    <Text style={s.label}>{review.items} sample items · {review.projects} projects · {review.members} members · {review.labels} mapped labels</Text>
    {review.mapped.map((row, i) => <Tile key={i} title={String(row.Title)} note={JSON.stringify(row)} />)}
    <Button onPress={onFinish}>Save preview to transfer history</Button>
  </>;
}
