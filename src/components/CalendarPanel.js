import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import NeoBox from './NeoBox';
import { colors, fonts } from '../theme';

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function ArrowButton({ label, onPress, children }) {
  return (
    <NeoBox offset={2} radius={9} borderWidth={2} onPress={onPress} accessibilityLabel={label}
      contentStyle={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 22, lineHeight: 24, color: colors.ink }}>{children}</Text>
    </NeoBox>
  );
}

export default function CalendarPanel() {
  const today = useMemo(() => new Date(), []);
  const [shown, setShown] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(today);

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
    <NeoBox contentStyle={{ padding: 13 }}>
      <View style={styles.heading}>
        <View>
          <Text style={styles.month}>{monthName}</Text>
          <Text style={styles.month}>{y}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 7 }}>
          <ArrowButton label="Previous month" onPress={() => shift(-1)}>‹</ArrowButton>
          <ArrowButton label="Next month" onPress={() => shift(1)}>›</ArrowButton>
        </View>
      </View>

      <View style={styles.grid}>
        {DAYS.map((d) => (
          <View key={d} style={styles.cell}><Text style={styles.dow}>{d}</Text></View>
        ))}
        {cells.map((date, i) => {
          if (!date) return <View key={i} style={styles.cell} />;
          const isToday = sameDay(date, today);
          const isSel = sameDay(date, selected);
          return (
            <View key={i} style={styles.cell}>
              <Pressable
                onPress={() => setSelected(date)}
                accessibilityLabel={`${monthName} ${date.getDate()}, ${y}`}
                accessibilityState={{ selected: isSel }}
                style={[
                  styles.day,
                  isToday && styles.today,
                  !isToday && isSel && styles.selected,
                ]}
              >
                <Text style={[styles.dayText, isToday && { color: '#fff', fontFamily: fonts.bold }]}>
                  {date.getDate()}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </NeoBox>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 },
  month: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 22, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, padding: 1.5, alignItems: 'center' },
  dow: { fontFamily: fonts.bold, fontSize: 10, color: '#817888', paddingTop: 2, paddingBottom: 4 },
  day: { width: '100%', height: 39, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1.5, borderColor: 'transparent' },
  dayText: { fontFamily: fonts.semi, fontSize: 13, color: '#332b3b' },
  today: { backgroundColor: '#292132', borderColor: '#292132' },
  selected: { borderColor: '#bb8cf5', borderWidth: 2 },
});
