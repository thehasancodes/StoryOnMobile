import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, Animated, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';
import IconButton from './IconButton';
import NeoBox from './NeoBox';
import { colors, fonts } from '../theme';

const HomeIcon = ({ color }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z" />
  </Svg>
);
const SettingsIcon = ({ color }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={12} cy={12} r={3} />
    <Path d="m10 3-1 3-3 1-3 3v4l3 3 3 1 1 3h4l1-3 3-1 3-3v-4l-3-3-3-1-1-3z" />
  </Svg>
);

function NavItem({ label, active, onPress, Icon }) {
  const color = active ? colors.ink : '#827889';
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={[styles.nav, active && styles.navActive]}>
      <Icon color={color} />
      <Text style={[styles.navText, active && { color: colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

export default function Drawer({ open, onClose, onHome, onSettings }) {
  const { width } = useWindowDimensions();
  const drawerW = Math.min(290, Math.min(width, 480) * 0.86);
  const x = useRef(new Animated.Value(-drawerW - 10)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(x, { toValue: open ? 0 : -drawerW - 10, duration: 200, useNativeDriver: true }),
      Animated.timing(fade, { toValue: open ? 1 : 0, duration: 200, useNativeDriver: true }),
    ]).start();
  }, [open, drawerW]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={open ? 'auto' : 'none'}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#1a142366', opacity: fade }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close navigation" />
      </Animated.View>

      <Animated.View style={[styles.drawer, { width: drawerW, transform: [{ translateX: x }] }]}>
        <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, padding: 15, gap: 19 }}>
          <View style={styles.head}>
            <View style={styles.brand}>
              <NeoBox offset={3} radius={15} borderWidth={2.5} backgroundColor={colors.purple}
                style={{ transform: [{ rotate: '-4deg' }] }}
                contentStyle={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 24 }}>🐉</Text>
              </NeoBox>
              <View style={{ flexShrink: 1 }}>
                <Text style={styles.brandName}>Guildboard</Text>
                <Text style={styles.brandSub} numberOfLines={2}>Your team's quest headquarters</Text>
              </View>
            </View>
            <IconButton size={32} label="Close navigation" onPress={onClose}>
              <Text style={{ fontSize: 23, lineHeight: 26, color: colors.ink }}>×</Text>
            </IconButton>
          </View>

          <View style={styles.chip}>
            <View style={styles.statusDot} />
            <Text style={styles.chipText}>GUILD SANCTUARY · LEVEL 2</Text>
          </View>

          <View>
            <Text style={styles.navLabel}>WORKSPACE</Text>
            <NavItem label="Home" active Icon={HomeIcon} onPress={onHome} />
          </View>

          <View style={{ marginTop: 'auto' }}>
            <NavItem label="Settings" Icon={SettingsIcon} onPress={onSettings} />
            <NeoBox offset={2} radius={14} borderWidth={2} style={{ marginTop: 8 }}
              contentStyle={styles.user}>
              <View style={styles.userAvatar}><Text style={{ fontSize: 18 }}>🧙‍♀️</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userName}>Guildmaster</Text>
                <Text style={styles.userSub}>Level 5 · Project lead</Text>
              </View>
              <Text style={{ color: '#8c8290', fontSize: 12, letterSpacing: 1 }}>•••</Text>
            </NeoBox>
          </View>
        </SafeAreaView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  drawer: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#fff8e9', borderRightWidth: 3, borderColor: colors.ink },
  head: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandName: { fontFamily: fonts.title, fontSize: 20, color: colors.ink },
  brandSub: { fontFamily: fonts.semi, fontSize: 10, color: colors.muted, marginTop: 2 },
  chip: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderWidth: 1.8, borderColor: colors.ink, borderRadius: 99, paddingVertical: 5, paddingHorizontal: 9 },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.green },
  chipText: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 0.5, color: colors.ink },
  navLabel: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.2, color: '#8a8090', marginLeft: 9, marginBottom: 7 },
  nav: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 11, borderRadius: 12, borderWidth: 2, borderColor: 'transparent' },
  navActive: { backgroundColor: colors.gold, borderColor: colors.ink },
  navText: { fontFamily: fonts.semi, fontSize: 14, color: '#4b4350' },
  user: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 10 },
  userAvatar: { width: 34, height: 34, borderRadius: 11, borderWidth: 2, borderColor: colors.ink, backgroundColor: '#ffe2a0', alignItems: 'center', justifyContent: 'center' },
  userName: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  userSub: { fontFamily: fonts.regular, fontSize: 10, color: colors.muted, marginTop: 2 },
});
