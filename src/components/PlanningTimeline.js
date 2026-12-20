import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { edit } from '../navigation';
import { planningDateLabel, planningRange, timelineLayout } from '../planningDates';
import { planningScope } from '../model';
import { Button, Tile } from './Controls';
import { ui as s } from '../styles/ui';
import { timeline as t } from '../styles/timeline';

function timelineRecords(data, resources) {
  return resources.flatMap(resource => data[resource].map(row => ({
    id: resource + ':' + row.id, recordId: row.id, resource, title: row.name || row.title,
    range: planningRange(resource, row), label: planningDateLabel(resource, row),
    progress: resource === 'milestones' ? row.progress : planningScope(data, resource, row.id).progress,
  })));
}

export default function PlanningTimeline({ data, resources }) {
  const layout = useMemo(() => timelineLayout(timelineRecords(data, resources)), [data, resources]);
  const open = row => edit(row.resource, { id: row.recordId });
  return <View style={s.space}>
    {!!layout.dated.length && <>
      <Text style={s.muted}>{layout.start} to {layout.end}. Swipe the timeline horizontally. Tap a name to edit dates.</Text>
      <ScrollView horizontal contentContainerStyle={t.canvas}>
        <View style={{ width: layout.width + 110 }}>
          <View style={t.axis}>{layout.ticks.map(tick => <Text key={tick.date} style={[s.muted, t.tick, { left: tick.left }]}>{tick.date}</Text>)}</View>
          {layout.dated.map(row => <View key={row.id} style={t.row}>
            <View style={t.caption}><Button onPress={() => open(row)}>{row.title}</Button>
              <Text style={s.muted}>{row.resource.slice(0, -1)} · {row.label} · {row.progress}%</Text></View>
            <View accessible accessibilityLabel={row.title + ', ' + row.label + ', ' + row.progress + '% complete'}
              style={[t.track, { width: layout.width }]}>
              {layout.ticks.map(tick => <View key={tick.date} style={[t.gridline, { left: tick.left }]} />)}
              <View style={[t.bar, { left: row.left, width: row.width }]} />
            </View>
          </View>)}
        </View>
      </ScrollView>
    </>}
    {!layout.dated.length && <Text style={s.muted}>Set planning dates to see a timeline.</Text>}
    {!!layout.undated.length && <Text style={s.heading}>Unscheduled / dates to confirm</Text>}
    {layout.undated.map(row => <Tile key={row.id} title={row.title} note={row.label} onPress={() => open(row)} />)}
  </View>;
}
