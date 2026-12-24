import { CalendarPanel as styles } from '../../styles/dashboard';
import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, useWindowDimensions } from 'react-native';
import { dateKey } from '../../workspace/model';
import { eventsOnDay, validDate } from '../../utils/planningDates';
import NeoBox from '../common/NeoBox';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function WeekGrid({ children }) {
  const { width, fontScale } = useWindowDimensions();
  // Allow two scaled digits, plus the cell padding and selection border.
  const minWidth = Math.ceil((18 * fontScale + 7) * DAYS.length);
  const shortLabels = width / fontScale < 310;
  const grid = <View style={[styles.grid, { minWidth }]}>
    {DAYS.map(day => (
      <View key={day} style={styles.cell}>
        <Text style={styles.dow} accessibilityLabel={day}>{day.slice(0, shortLabels ? 1 : 3).toUpperCase()}</Text>
      </View>
    ))}
    {children}
  </View>;
  return <ScrollView horizontal contentContainerStyle={styles.gridContent} alwaysBounceHorizontal={false}>
    {grid}
  </ScrollView>;
}

const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function ArrowButton({ label, onPress, children }) {
  return (
    <NeoBox offset={2} radius={9} borderWidth={2} onPress={onPress} accessibilityLabel={label}
      contentStyle={styles.arrow}>
      <Text style={styles.arrowText}>{children}</Text>
    </NeoBox>
  );
}

export default function CalendarPanel({ items = [], events = [], todayKey = dateKey(new Date()), initialDay = "", onSelect = undefined }) {
  return <CalendarContent todayKey={todayKey} key={initialDay} items={items} events={events} initialDay={initialDay} onSelect={onSelect} />;
}

function CalendarContent({ items, events, initialDay, onSelect, todayKey }) {
  const today = useMemo(() => new Date(todayKey + 'T12:00:00'), [todayKey]);
  const [selected, setSelected] = useState(() => {
    const date = new Date(initialDay + "T12:00:00");
    return !validDate(initialDay) ? today : date;
  });
  const [shown, setShown] = useState(selected);

  const deadlines = useMemo(() => new Set(items.map(i => i.due)), [items]);
  const y = shown.getFullYear();
  const m = shown.getMonth();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const monthName = shown.toLocaleString(undefined, { month: 'long' });

  const cells = Array.from({ length: 42 }, (_, i) => {
    const d = i - offset + 1;
    return d < 1 || d > daysInMonth ? null : new Date(y, m, d);
  });

  const shift = (n) => setShown(new Date(y, m + n, 1));

  return (
    <NeoBox contentStyle={styles.container}>
      <View style={styles.heading}>
        <View>
          <Text style={styles.month}>{monthName}</Text>
          <Text style={styles.month}>{y}</Text>
        </View>
        <View style={styles.controls}>
          <ArrowButton label="Today" onPress={() => { setShown(today); setSelected(today); onSelect?.(dateKey(today)); }}>◎</ArrowButton>
          <ArrowButton label="Previous month" onPress={() => shift(-1)}>‹</ArrowButton>
          <ArrowButton label="Next month" onPress={() => shift(1)}>›</ArrowButton>
        </View>
      </View>

      <WeekGrid>
        {cells.map((date, i) => {
          if (!date) return <View key={i} style={styles.cell} />;
          const isToday = sameDay(date, today);
          const isSel = sameDay(date, selected);
          const hasEvents = deadlines.has(dateKey(date)) || eventsOnDay(events, dateKey(date)).length > 0;
          return (
            <View key={i} style={styles.cell}>
              <Pressable
                accessibilityRole="button" onPress={() => { setSelected(date); onSelect?.(dateKey(date)); }}
                accessibilityLabel={`${monthName} ${date.getDate()}, ${y}${hasEvents ? ', has scheduled work' : ''}`}
                accessibilityState={{ selected: isSel }}
                style={[
                  styles.day,
                  isToday && styles.today,
                  !isToday && isSel && styles.selected,
                ]}
              >
                <Text style={[styles.dayText, isToday && styles.todayText]}>
                  {date.getDate()}
                </Text>
                {hasEvents && <View style={styles.marker} />}
              </Pressable>
            </View>
          );
        })}
      </WeekGrid>
    </NeoBox>
  );
}
