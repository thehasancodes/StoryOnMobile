import { Drawer as styles } from '../../styles/shell';
import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Alert, Modal, ScrollView, Animated, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useWorkspace } from '../../workspace/Workspace';
import { groups } from '../../navigation/navigation';
import IconButton from '../common/IconButton';
import NeoBox from '../common/NeoBox';
import { colors } from '../../styles/theme';

const icons = {
  Home: '⌂', Projects: '▦', 'Work items': '◈', Board: '▤', Cycles: '◷', Modules: '◇',
  Calendar: '▦', Milestones: '◇', Initiatives: '✦', Pages: '▧', Analytics: '◒',
  Team: '♙', Notifications: '♢', Account: '◉',
};

function NavItem({ label, active, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: active }}
      style={[styles.nav, active && styles.navActive]}>
      <Text accessible={false} style={styles.symbol}>{icons[label]}</Text>
      <Text style={[styles.navText, active && styles.activeText]}>{label}</Text>
    </Pressable>
  );
}

export default function Drawer({ open, onClose, active, name, user = undefined, onNavigate, onClosed = undefined }) {
  const { signOut } = useWorkspace();
  const [busy, setBusy] = useState(false);
  async function logout() {
    if (busy) return;
    setBusy(true);
    try { await signOut(); }
    catch (error) { Alert.alert('Could not sign out', error.message); }
    finally { setBusy(false); }
  }
  const { width, fontScale } = useWindowDimensions();
  const drawerW = Math.min(Math.max(290, 190 + 100 * fontScale), width - 24);
  const compact = drawerW < 140 + 118 * fontScale;
  const [x] = useState(() => new Animated.Value(-drawerW - 10));
  const [fade] = useState(() => new Animated.Value(0));
  const [visible, setVisible] = useState(open);
  if (open && !visible) setVisible(true);

  useEffect(() => {
    if (!visible) return;
    const animation = Animated.parallel([
      Animated.timing(x, { toValue: open ? 0 : -drawerW - 10, duration: 200, useNativeDriver: true }),
      Animated.timing(fade, { toValue: open ? 1 : 0, duration: 200, useNativeDriver: true }),
    ]);
    animation.start(({ finished }) => { if (finished && !open) { setVisible(false); onClosed?.(); } });
    return () => animation.stop();
  }, [visible, open, drawerW, x, fade, onClosed]);

  if (!visible) return null;
  return (
    <Modal transparent visible={visible} onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.overlay, { opacity: fade }]}>
        <Pressable style={styles.flex} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close navigation" />
      </Animated.View>

      <Animated.View style={[styles.drawer, { width: drawerW, transform: [{ translateX: x }] }]}>
        <SafeAreaView edges={['top', 'bottom']} style={styles.inner}>
          <View style={styles.head}>
            <View style={styles.brand}>
              {!compact && <NeoBox offset={3} radius={15} borderWidth={2.5} backgroundColor={colors.purple}
                style={styles.tilt}
                contentStyle={styles.crest}>
                <Text style={styles.dragon}>🐉</Text>
              </NeoBox>}
              <View style={styles.shrink}>
                <Text style={styles.brandName}>Guildboard</Text>
                {!compact && <Text style={styles.brandSub}>Your team&apos;s quest headquarters</Text>}
              </View>
            </View>
            <IconButton label="Close navigation" onPress={onClose}>
              <Text style={styles.close}>×</Text>
            </IconButton>
          </View>

          <View style={styles.chip}>
            <View style={styles.statusDot} />
            <Text style={styles.chipText}>{name === 'StoryOn' ? 'GUILD SANCTUARY · LEVEL 2' : name.toUpperCase()}</Text>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {Object.entries(groups).map(([group, names]) => (
              <View key={group} style={styles.group}>
                <Text style={styles.navLabel}>{group.toUpperCase()}</Text>
                {names.map(label => <NavItem key={label} label={label} active={active === label}
                  onPress={() => onNavigate(label)} />)}
              </View>
            ))}
          </ScrollView>
          <View>
            <NeoBox onPress={logout} disabled={busy} accessibilityLabel="Sign out" offset={2} radius={14} borderWidth={2} style={styles.profile}
              contentStyle={styles.user}>
              <View style={styles.userAvatar}><Text style={styles.emoji}>🧙‍♀️</Text></View>
              <View style={styles.flex}>
                <Text style={styles.userName}>{user?.display_name || 'Guildmaster'}</Text>
                <Text style={styles.userSub}>{user?.email}</Text>
              </View>
              <Text style={styles.more}>{busy ? 'Signing out…' : 'Sign out'}</Text>
            </NeoBox>
          </View>
        </SafeAreaView>
      </Animated.View>
    </Modal>
  );
}
