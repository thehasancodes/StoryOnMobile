import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Animated, AppState, FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useWorkspace } from '../../workspace/Workspace';
import { edit, openItem } from '../../navigation/navigation';
import { statuses, transition } from '../../workspace/model';
import { dropLane, laneWidth, laneGap, laneStep } from '../../utils/workFeatures';
import { ui as s } from '../../styles/ui';
import { colors } from '../../styles/theme';
import TaskRow from '../../components/work/TaskRow';
import DeleteButton from '../../components/common/DeleteButton';
import { Button, Choices } from '../../components/common/Controls';

const shortcuts = new Map(statuses.map(status => [status, statuses.filter(next => next !== status).slice(0, 2)]));

function BoardCard({ item, drag, move, saving }) {
  const [expanded, setExpanded] = useState(false);
  return <View style={s.tight}>
    <TaskRow task={item} onOpen={() => openItem(item.id)} />
    <View style={s.wrap}>
      <View style={styles.handle} accessible={false}
        onStartShouldSetResponder={() => !saving}
        onResponderGrant={event => drag.start(item, event.nativeEvent)}
        onResponderMove={event => drag.track(event.nativeEvent)}
        onResponderRelease={event => drag.finish(event.nativeEvent)}
        onResponderTerminationRequest={() => false}
        onResponderTerminate={drag.cancel}>
        <Text style={s.label}>⠿ Drag</Text>
      </View>
      <Button color={colors.cream} disabled={saving} accessibilityLabel={(expanded ? 'Cancel moving ' : 'Move ') + item.id}
        onPress={() => setExpanded(!expanded)}>{expanded ? 'Cancel move' : 'Move'}</Button>
    </View>
    {!expanded && <View style={s.wrap}>
      {shortcuts.get(item.status).map(status => <Button key={status} color={colors.cream} disabled={saving}
        accessibilityLabel={'Move ' + item.id + ' to ' + status}
        onPress={() => move(item, status)}>{(status === 'Done' ? '✓ ' : '→ ') + status}</Button>)}
    </View>}
    {expanded && <Choices label={'Move ' + item.id + ' to'} options={statuses} value={item.status}
      onChange={async status => { if (await move(item, status)) setExpanded(false); }} disabled={saving} />}
    <DeleteButton resource="items" record={item} />
  </View>;
}

export default function Board() {
  const { summary, save, refresh, refreshing } = useWorkspace();
  const lanes = useMemo(() => {
    const groups = new Map(statuses.map(status => [status, []]));
    for (const task of summary.tasks) groups.get(task.status)?.push(task);
    return groups;
  }, [summary.tasks]);
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(null);
  const [target, setTarget] = useState(-1);
  const [x] = useState(() => new Animated.Value(0));
  const [y] = useState(() => new Animated.Value(0));
  const frame = useRef(null);
  const scroll = useRef(null);
  const offset = useRef(0);
  const active = useRef(null);
  const timer = useRef(null);
  const cancel = useCallback(() => {
    clearInterval(timer.current);
    timer.current = null;
    active.current = null;
    setDragging(null);
    setTarget(-1);
  }, []);
  useFocusEffect(useCallback(() => {
    const listener = AppState.addEventListener('change', state => {
      if (state !== 'active' && active.current) cancel();
    });
    return () => { listener.remove(); if (active.current) cancel(); };
  }, [cancel]));

  async function move(item, status) {
    if (saving || !status || status === item.status) return false;
    setSaving(true);
    try { return await save('items', transition(item, status), item.id, item.id + ' moved to ' + status); }
    finally { setSaving(false); }
  }

  function highlight(state) {
    const lane = dropLane(state.left, state.top, offset.current, state.width, state.height, statuses.length);
    if (state.lane !== lane) { state.lane = lane; setTarget(lane); }
  }
  function track({ pageX, pageY }) {
    const state = active.current;
    if (!state?.width) return;
    state.left = pageX - state.pageX;
    state.top = pageY - state.pageY;
    x.setValue(Math.max(0, Math.min(state.left - 72, state.width - 144)));
    y.setValue(Math.max(0, state.top - 62));
    highlight(state);
    // Only poll while a stationary finger can move the viewport.
    const { left, top, width, height } = state;
    const outside = top < 0 || top >= height || left < 0 || left >= width;
    const step = outside ? 0 : left < 36 ? -14 : left > width - 36 ? 14 : 0;
    if (state.step === step) return;
    state.step = step;
    clearInterval(timer.current);
    if (!step) return;
    const end = statuses.length * laneStep - laneGap - width;
    timer.current = setInterval(() => {
      const next = Math.max(0, Math.min(end, offset.current + step));
      if (next === offset.current) return clearInterval(timer.current);
      offset.current = next;
      scroll.current?.scrollTo({ x: next, animated: false });
      highlight(state);
    }, 32);
  }
  function start(item, touch) {
    if (active.current || saving) return;
    const state = { item, lane: -1, pageX: 0, pageY: 0, width: 0, height: 0, left: 0, top: 0 };
    active.current = state;
    frame.current?.measure((_x, _y, width, height, pageX, pageY) => {
      if (active.current !== state) return;
      Object.assign(state, { width, height, pageX, pageY });
      track(touch);
      setDragging(item);
    });
  }
  function finish(touch) {
    const state = active.current;
    if (!state) return;
    track(touch);
    cancel();
    if (state.lane >= 0) move(state.item, statuses[state.lane]);
  }
  const drag = { start, track, cancel, finish };
  return <View style={styles.board}>
    <View style={s.between}>
      <Text style={s.title}>Board</Text>
      <Button onPress={() => edit('items')}>＋ Add work item</Button>
    </View>
    <Text style={s.muted}>{summary.tasks.length} work items · Use Move or slide the Drag handle to another column. Hold near the edge to scroll.</Text>
    <View ref={frame} collapsable={false} style={s.flex} onLayout={() => { if (active.current) cancel(); }}>
      <ScrollView ref={scroll} horizontal snapToInterval={laneStep} decelerationRate="fast"
        scrollEnabled={!dragging} removeClippedSubviews={false} contentContainerStyle={styles.lanes}
        scrollEventThrottle={16} onScroll={event => { offset.current = event.nativeEvent.contentOffset.x; }}>
        {statuses.map((status, index) => {
          const items = lanes.get(status);
          const selected = dragging && target === index && dragging.status !== status;
          return <View style={[styles.lane, selected && styles.target]} key={status}>
            <View style={s.between}>
              <Text style={s.heading}>{status} · {items.length}</Text>
              <Button accessibilityLabel={'Add item to ' + status} onPress={() => edit('items', { status })}>＋</Button>
            </View>
            <FlatList initialNumToRender={4} refreshing={refreshing} onRefresh={dragging ? undefined : () => refresh('Board')}
              data={items} keyExtractor={item => item.id} scrollEnabled={!dragging}
              contentContainerStyle={s.space} ListEmptyComponent={<Text style={s.muted}>Drop a quest here</Text>}
              renderItem={({ item }) => <BoardCard item={item} drag={drag} move={move} saving={saving} />} />
          </View>;
        })}
      </ScrollView>
      {dragging && <Animated.View pointerEvents="none" style={[styles.ghost, { transform: [{ translateX: x }, { translateY: y }] }]}>
        <Text style={s.label}>{dragging.id}</Text>
        <Text style={s.body}>{target < 0 || statuses[target] === dragging.status ? 'Cancel' : '→ ' + statuses[target]}</Text>
      </Animated.View>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  board: { flex: 1, padding: 15, gap: 12 },
  lanes: { gap: laneGap },
  lane: { width: laneWidth, gap: 10, padding: 10, borderRadius: 15, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.paper },
  handle: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: colors.lavender, borderRadius: 10 },
  target: { backgroundColor: colors.mint },
  ghost: { position: 'absolute', top: 0, left: 0, width: 144, backgroundColor: colors.gold, borderRadius: 12, borderWidth: 2, borderColor: colors.ink, padding: 8 },
});
