import { Text, View } from 'react-native';
import { edit, openItem } from '../navigation';
import { planningLinks, planningScope } from '../model';
import { cycleCountdown, planningDateLabel } from '../planningDates';
import { ui as s } from '../styles/ui';
import Panel from './Panel';
import { Progress, Tile } from './Controls';
import { initiativeScope } from '../reporting';

export default function PlanningRecord({ data, kind, row, today }) {
  const singular = kind.slice(0, -1);
  const initiative = kind === 'initiatives';
  const initiativeData = initiative ? initiativeScope(data, row) : null;
  const scope = initiativeData || (Object.values(planningLinks).includes(kind) ? planningScope(data, kind, row.id) : null);
  return <Panel title={row.name || row.title}
    subtitle={[row.status, row.project, kind === 'initiatives' ? '' : planningDateLabel(kind, row), row.lead || row.owner].filter(Boolean).join(' · ')}
    actionLabel="Edit" onAction={() => edit(kind, { id: row.id })}>
    <View style={s.space}>
      {kind === 'cycles' && <Text style={s.label}>{cycleCountdown(row, today)}</Text>}
      {kind === 'milestones' && row.progress === 100 && <Text style={s.muted}>
        {row.completedAt ? 'Completed ' + new Date(row.completedAt).toLocaleDateString() : 'Completed · completion date was not recorded'}
      </Text>}
      <Progress value={scope ? scope.progress : row.progress} color={row.color} />
      {scope ? <>
        <Text style={s.muted}>{scope.completed} of {scope.total} linked items completed</Text>
        {!scope.total && <Text style={s.muted}>{initiative ? 'Link projects in the initiative editor to start tracking progress.' : `Assign this ${singular} when editing a work item to start tracking progress.`}</Text>}
        {initiativeData && <Text style={s.muted}>{initiativeData.projects.length} linked projects</Text>}
        {scope.items.map(item => <Tile key={item.id} title={item.title} note={item.id + ' · ' + item.status}
          onPress={() => openItem(item.id)} />)}
      </> : <>
        {!!row.total && <Text style={s.muted}>{row.completed} of {row.total} completed</Text>}
        {!!row.items && <Text style={s.muted}>{row.items} work items</Text>}
      </>}
      {!initiative && !!row.projects && <Text style={s.muted}>{row.projects} projects</Text>}
    </View>
  </Panel>;
}
