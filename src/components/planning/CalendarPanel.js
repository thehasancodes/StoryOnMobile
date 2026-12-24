import { CalendarPanel as styles } from '../../styles/dashboard';
import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, useWindowDimensions } from 'react-native';
import { dateKey } from '../../workspace/model';
import { validDate } from '../../utils/planningDates';
import NeoBox from '../common/NeoBox';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function WeekGrid({ children }) {
  const { width, fontScale } = useWindowDimensions();
  const shortLabels = width / fontScale < 310;
  return <View style={styles.grid}>
    {DAYS.map(day => (
      <View key={day} style={styles.cell}>
        <Text style={styles.dow} numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={day}>{day.slice(0, shortLabels ? 1 : 3).toUpperCase()}</Text>
      </View>
    ))}
    {children}
  </View>;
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

  const deadlines = useMemo(() => {
    const dates = new Set();
    for (const item of items) if (item.due) dates.add(item.due);
    return dates;
  }, [items]);
  const y = shown.getFullYear();
  const m = shown.getMonth();
  const cells = useMemo(() => {
    const offset = (new Date(y, m, 1).getDay() + 6) % 7; // Monday-first
    const last = new Date(y, m + 1, 0).getDate();
    return Array.from({ length: 42 }, (_, i) => {
      const day = i - offset + 1;
      return day < 1 || day > last ? null : new Date(y, m, day);
    });
  }, [y, m]);
  const monthName = shown.toLocaleString(undefined, { month: 'long' });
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
          const key = dateKey(date);
          const hasEvents = deadlines.has(key) || events.some(event => event.start <= key && event.end >= key);
          return (
            <View key={i} style={styles.cell}>
              <Pressable
                accessibilityRole="button" onPress={() => { setSelected(date); onSelect?.(key); }}
                accessibilityLabel={`${monthName} ${date.getDate()}, ${y}${hasEvents ? ', has scheduled work' : ''}`}
                accessibilityState={{ selected: isSel }}
                style={[
                  styles.day,
                  isToday && styles.today,
                  !isToday && isSel && styles.selected,
                ]}
              >
                <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.dayText, isToday && styles.todayText]}>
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
