import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme';

export default function Welcome() {
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(new Date());
  return (
    <View>
      <Text style={styles.eyebrow}>{`${weekday} · Guild headquarters`.toUpperCase()}</Text>
      <Text style={styles.h1}>Welcome back, Guildmaster! ✨</Text>
      <Text style={styles.p}>Your party has been busy. Here's the latest from across your campaigns.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.4, color: '#817487' },
  h1: { fontFamily: fonts.title, fontSize: 27, lineHeight: 30, marginTop: 7, marginBottom: 6, color: colors.ink },
  p: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.muted },
});
