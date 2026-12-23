import { Header as styles } from '../../styles/shell';
import React from 'react';
import { View, Text, Pressable, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import IconButton from '../common/IconButton';
import NeoBox from '../common/NeoBox';
import { back } from '../../navigation/navigation';
import { colors, stackColors } from '../../styles/theme';

function Hamburger() {
  return (
    <View style={styles.hamburger}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={styles.bar} />
      ))}
    </View>
  );
}

export default function Header({ onMenu, onNotifications, onProfile, onMembers, title, onSearch, onNew, members, unread }) {
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 370;
  const onlineCount = members.filter(m => m.online).length;
  const avatars = members.slice(0, 3).map(m => m.avatar);
  if (members.length > 3) avatars.push("+" + (members.length - 3));
  return (
    <SafeAreaView edges={['top']} style={styles.header}>
      <View style={styles.row}>
        <IconButton label="Open navigation" onPress={onMenu}><Hamburger /></IconButton>

        <View style={styles.brand}>
          {!compact && <NeoBox offset={2} radius={11} borderWidth={2.5} backgroundColor={colors.purple}
            contentStyle={styles.crest} style={styles.tilt}>
            <Text style={styles.dragon}>🐉</Text>
          </NeoBox>}
          <View style={styles.shrink}>
            <Text style={styles.brandName} numberOfLines={1}>Guildboard</Text>
            <Text style={styles.brandSub} numberOfLines={1}>Your team&apos;s quest headquarters</Text>
          </View>
        </View>

        <View>
          <IconButton label="Notifications" onPress={onNotifications}>🔔</IconButton>
          {unread && <View style={styles.dot} pointerEvents="none" />}
        </View>
        <IconButton label="Profile" onPress={onProfile}>🧙‍♀️</IconButton>
      </View>

      <View style={styles.meta}>
        <View style={styles.breadcrumb}>
          {title !== "Home" && <Pressable onPress={back} hitSlop={8} accessibilityRole="button" accessibilityLabel="Go back"><Text style={styles.back}>‹</Text></Pressable>}
          <Text style={styles.crumb} numberOfLines={1}>{title}</Text>
        </View>
        <IconButton label="Search workspace" size={34} onPress={onSearch}>🔍</IconButton>
        <IconButton label="New work item" size={34} onPress={onNew}>＋</IconButton>

        <NeoBox offset={2} radius={12} borderWidth={2} onPress={onMembers}
          accessibilityLabel="View guild members"
          contentStyle={styles.people}>
          {!compact && title === "Home" && <View style={styles.stack}>
            {avatars.map((a, i) => (
              <View key={i} style={[styles.stackItem, { backgroundColor: stackColors[i], marginLeft: i ? -4 : 0 }]}>
                <Text style={styles.avatar}>{a}</Text>
              </View>
            ))}
          </View>}
          <Text style={styles.peopleText}>{onlineCount} online</Text>
          <Text style={styles.chevron}>⌄</Text>
        </NeoBox>
      </View>
    </SafeAreaView>
  );
}
