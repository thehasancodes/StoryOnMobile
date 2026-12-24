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

export default function Header({ onMenu, onNotifications, onProfile, onMembers, title, onSearch, onNew, members, activeMembers, unread }) {
  const { width, fontScale } = useWindowDimensions();
  // Make room for the wordmark before moving secondary actions to their own row.
  const compact = width < 240 + 135 * fontScale;
  const narrow = width < 190 + 110 * fontScale;
  const memberCount = members.length + (members.length === 1 ? ' member' : ' members');
  const avatars = members.slice(0, 3).map(m => m.avatar);
  if (members.length > 3) avatars.push('+' + (members.length - 3));
  const notifications = (
    <View>
      <IconButton label={unread ? 'Notifications, unread' : 'Notifications'} onPress={onNotifications}>🔔</IconButton>
      {unread && <View style={styles.dot} pointerEvents="none" />}
    </View>
  );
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
            <Text style={[styles.brandName, narrow && styles.smallBrand]}>Guildboard</Text>
            {!compact && <Text style={styles.brandSub}>Your team&apos;s quest headquarters</Text>}
          </View>
        </View>

        {!narrow && notifications}
        <IconButton label="Profile" onPress={onProfile}>🧙‍♀️</IconButton>
      </View>

      <View style={styles.meta}>
        <View style={styles.breadcrumb}>
          {title !== 'Home' && <Pressable onPress={back} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Go back"><Text style={styles.back}>‹</Text></Pressable>}
          <Text style={styles.crumb} accessibilityRole="header">{title}</Text>
        </View>
        <View style={styles.actions}>
          {narrow && notifications}
          <IconButton label="Search workspace" onPress={onSearch}>🔍</IconButton>
          <IconButton label="New work item" onPress={onNew}>＋</IconButton>
          <NeoBox offset={2} radius={12} borderWidth={2} onPress={onMembers}
            accessibilityLabel={'View guild members, ' + memberCount + ', ' + activeMembers + ' active'} contentStyle={styles.people}>
            {!compact && title === 'Home' && avatars.length > 0 && <View style={styles.stack}>
              {avatars.map((a, i) => (
                <View key={i} style={[styles.stackItem, { backgroundColor: stackColors[i], marginLeft: i ? -4 : 0 }]}>
                  <Text style={styles.avatar}>{a}</Text>
                </View>
              ))}
            </View>}
            <View>
              <Text style={styles.peopleText}>{memberCount}</Text>
              <Text style={styles.peopleText}>{activeMembers} Active</Text>
            </View>
          </NeoBox>
        </View>
      </View>
    </SafeAreaView>
  );
}
