import { Welcome as styles } from '../styles/dashboard';
import React from 'react';
import { View, Text } from 'react-native';


export default function Welcome() {
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(new Date());
  return (
    <View>
      <Text style={styles.eyebrow}>{`${weekday} · Guild headquarters`.toUpperCase()}</Text>
      <Text style={styles.h1}>Welcome back, Guildmaster! ✨</Text>
      <Text style={styles.p}>Your party has been busy. Here&apos;s the latest from across your campaigns.</Text>
    </View>
  );
}
