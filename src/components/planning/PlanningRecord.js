import { Text, View } from 'react-native';
import { edit } from '../../navigation/navigation';
import { cycleCountdown, planningDateLabel, planningRange } from '../../utils/planningDates';
import { ui as s } from '../../styles/ui';
import Panel from '../common/Panel';
import { Button, Progress } from '../common/Controls';

export default function PlanningRecord({ kind, row, today }) {
  const cycle = kind === 'cycles';
  const date = kind === 'initiatives' ? '' : row.dates || row.date || planningDateLabel(kind, row);
  return <Panel title={row.name || row.title}
    subtitle={[row.status, row.project, date, row.lead || row.owner].filter(Boolean).join(' · ')}>
    <View style={s.space}>
      {!!(row.description || row.goal) && <Text style={s.body}>{row.description || row.goal}</Text>}
      {cycle && !!planningRange(kind, row) && <Text style={s.label}>{cycleCountdown(row, today)}</Text>}
      <Progress value={row.progress} color={row.color} />
      {cycle && <>
        <Text style={s.muted}>{row.completed} completed · {Math.max(row.total - row.completed, 0)} remaining</Text>
        <Button onPress={() => edit('cycles', { id: row.id })}>Edit cycle</Button>
      </>}
      {row.items != null && <Text style={s.muted}>{row.items} work items</Text>}
      {row.projects != null && <Text style={s.muted}>{row.projects} projects</Text>}
    </View>
  </Panel>;
}
