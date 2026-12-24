import { Text, View } from 'react-native';
import { firstMatching } from '../../workspace/model';
import { go, openItem } from '../../navigation/navigation';
import { ui as s } from '../../styles/ui';
import Panel from '../common/Panel';
import { Progress, Tile } from '../common/Controls';

export default function CycleSummary({ cycle, items = undefined }) {
  // The current API supplies totals and display dates, but omits item-level links.
  const linked = cycle && items && firstMatching(items, 5, item => item.cycleId === cycle.id);
  return <Panel title="Current cycle ◷" subtitle={cycle?.dates || 'Create a cycle to plan work'}
    actionLabel={items ? 'View board →' : 'Open'} onAction={() => go(items ? 'Board' : 'Cycles')}>
    {cycle ? <View style={s.space}>
      <Text style={s.heading}>{cycle.name}</Text>
      <Progress value={cycle.progress} color={cycle.color} />
      <Text style={s.label}>{cycle.completed} completed · {Math.max(cycle.total - cycle.completed, 0)} remaining</Text>
      {!!linked?.length && <>
        <Text style={s.heading}>Current cycle scope</Text>
        {linked.map(item => <Tile key={item.id} title={item.title}
          note={[item.id, item.priority, (item.estimate ?? '—') + ' pts'].join(' · ')} onPress={() => openItem(item.id)} />)}
      </>}
    </View> : <Text style={s.body}>No active cycle</Text>}
  </Panel>;
}
