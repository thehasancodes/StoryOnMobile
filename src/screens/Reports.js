import { useState } from 'react';
import { Text, View } from 'react-native';
import { useWorkspace } from '../Workspace';
import { useToday } from '../hooks';
import { dayNumber, dayString } from '../planningDates';
import { analytics, reportRangeError, weeklyEffort } from '../reporting';
import { openItem } from '../navigation';
import { ui as s } from '../styles/ui';
import Panel from '../components/Panel';
import { Choices, Field, Tile } from '../components/Controls';

export function ReportTrends() {
  const { data } = useWorkspace();
  const today = useToday();
  const [from, setFrom] = useState(dayString(dayNumber(today) - 29));
  const [to, setTo] = useState(today);
  const [project, setProject] = useState('');
  const error = reportRangeError(from, to);
  const report = analytics(data, from, to, project);
  const max = report ? Math.max(1, ...report.trends.map(day => Math.max(day.created, day.completed))) : 1;
  return <Panel title="Trends, velocity and lead time">
    <View style={s.space}>
      <Text style={s.muted}>UTC dates. History begins when changes are recorded; older demo history is not estimated.</Text>
      <Field label="From (YYYY-MM-DD)" value={from} onChange={setFrom} />
      <Field label="To (YYYY-MM-DD)" value={to} onChange={setTo} />
      <Choices label="Project" options={[['', 'All projects'], ...data.projects.map(row => [row.id, row.name])]} value={project} onChange={setProject} />
      {!!error && <Text style={s.error}>{error}</Text>}
      {report && <>
        <Text style={s.label}>{report.created} created · {report.completed} completion transitions · {report.uniqueCompleted} distinct completed items</Text>
        <Text style={s.body}>Mean lead time: {report.leadTime === null ? 'Not enough recorded history' : report.leadTime.toFixed(2) + ' days'} ({report.leadTimeSamples} samples)</Text>
        <Text style={s.muted}>Lead time is creation to first completion. Velocity counts each item once in this range, using its last completion and recorded points/cycle. Re-completions appear in daily trends.</Text>
        {report.trends.filter(day => day.created || day.completed).map(day => <View key={day.day} style={s.tight}>
          <Text style={s.label}>{day.day}: {day.created} created / {day.completed} completed</Text>
          <View style={s.track}><View style={[s.fill, { width: `${day.created / max * 100}%`, backgroundColor: '#4ae3b5' }]} /></View>
          <View style={s.track}><View style={[s.fill, { width: `${day.completed / max * 100}%`, backgroundColor: '#c084fc' }]} /></View>
        </View>)}
        {!report.created && !report.completed && <Text style={s.muted}>No recorded events in this range.</Text>}
        {report.velocity.map(cycle => <Tile key={cycle.id} title={cycle.name} note={`${cycle.items} items · ${cycle.points} points completed`} />)}
      </>}
    </View>
  </Panel>;
}

export function WeeklyEffort() {
  const { data } = useWorkspace();
  const report = weeklyEffort(data);
  const weeks = [...new Set(report.rows.map(row => row.week))];
  return <Panel title="Weekly effort">
    <View style={s.space}>
      <Text style={s.muted}>Weeks start Monday (UTC). {report.undated} older undated logs excluded.</Text>
      <Text style={s.label}>{(report.seconds / 3600).toFixed(2)} hours across dated logs</Text>
      {!weeks.length && <Text style={s.muted}>Log time to see weekly summaries.</Text>}
      {weeks.map(week => {
        const rows = report.rows.filter(row => row.week === week);
        return <View key={week} style={s.space}>
          <Text style={s.heading}>Week of {week} · {(rows.reduce((sum, row) => sum + row.seconds, 0) / 3600).toFixed(2)} h</Text>
          {[...new Set(rows.map(row => row.projectId))].map(projectId => {
            const projectRows = rows.filter(row => row.projectId === projectId);
            return <View key={projectId} style={s.space}>
              <Text style={s.label}>{projectRows[0].project} · {(projectRows.reduce((sum, row) => sum + row.seconds, 0) / 3600).toFixed(2)} h</Text>
              {projectRows.map(row => <Tile key={row.itemId} title={row.title} note={`${(row.seconds / 60).toFixed(1)} minutes`} onPress={() => openItem(row.itemId)} />)}
            </View>;
          })}
        </View>;
      })}
    </View>
  </Panel>;
}
