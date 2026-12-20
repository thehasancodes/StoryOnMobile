import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import IconButton from './IconButton';
import NeoBox from './NeoBox';
import { colors, fonts } from '../theme';

const stackColors = ['#ffe2a0', '#c8f4e7', '#e7d6ff', '#ffd5d9'];

function Hamburger() {
  return (
    <View style={{ gap: 4, alignItems: 'center' }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ width: 18, height: 2, borderRadius: 2, backgroundColor: colors.ink }} />
      ))}
    </View>
  );
}

export default function Header({ onMenu, onNotifications, onProfile, onMembers, onlineCount = 4 }) {
  return (
    <SafeAreaView edges={['top']} style={styles.header}>
      <View style={styles.row}>
        <IconButton label="Open navigation" onPress={onMenu}><Hamburger /></IconButton>

        <View style={styles.brand}>
          <NeoBox offset={2} radius={11} borderWidth={2.5} backgroundColor={colors.purple}
            contentStyle={styles.crest} style={{ transform: [{ rotate: '-4deg' }] }}>
            <Text style={{ fontSize: 20 }}>🐉</Text>
          </NeoBox>
          <View style={{ flexShrink: 1 }}>
            <Text style={styles.brandName}>Guildboard</Text>
            <Text style={styles.brandSub} numberOfLines={1}>Your team's quest headquarters</Text>
          </View>
        </View>

        <View>
          <IconButton label="Notifications" onPress={onNotifications}>🔔</IconButton>
          <View style={styles.dot} pointerEvents="none" />
        </View>
        <IconButton label="Profile" onPress={onProfile}>🧙‍♀️</IconButton>
      </View>

      <View style={styles.meta}>
        <View style={styles.breadcrumb}>
          <Text style={styles.crumb}>GUILDHALL</Text>
          <Text style={[styles.crumb, { color: '#b4aab7' }]}>/</Text>
          <Text style={[styles.crumb, { color: colors.ink }]}>Home</Text>
        </View>

        <NeoBox offset={2} radius={12} borderWidth={2} onPress={onMembers}
          accessibilityLabel="View guild members"
          contentStyle={styles.people}>
          <View style={styles.stack}>
            {['🧝', '🧙', '🧚', '+2'].map((a, i) => (
              <View key={i} style={[styles.stackItem, { backgroundColor: stackColors[i], marginLeft: i ? -4 : 0 }]}>
                <Text style={{ fontSize: 12, fontFamily: fonts.bold }}>{a}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.peopleText}>{onlineCount} online</Text>
          <Text style={{ fontSize: 12 }}>⌄</Text>
        </NeoBox>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: '#fff8e9', borderBottomWidth: 2.5, borderColor: colors.ink, paddingHorizontal: 14, paddingBottom: 10, paddingTop: 12, zIndex: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 0 },
  crest: { width: 35, height: 35, alignItems: 'center', justifyContent: 'center' },
  brandName: { fontFamily: fonts.title, fontSize: 20, color: colors.ink, lineHeight: 22 },
  brandSub: { fontFamily: fonts.semi, fontSize: 9, color: colors.muted },
  dot: { position: 'absolute', top: 5, right: 8, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.coral, borderWidth: 1, borderColor: colors.ink },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 11 },
  breadcrumb: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  crumb: { fontFamily: fonts.semi, fontSize: 11, color: colors.muted },
  people: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 3, paddingLeft: 5, paddingRight: 7 },
  stack: { flexDirection: 'row' },
  stackItem: { width: 22, height: 22, borderRadius: 8, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  peopleText: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink },
});
