import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import NeoBox from './NeoBox';
import { colors, fonts } from '../theme';

/** Shared card with a heading, subtitle and optional right-side action. */
export default function Panel({ title, subtitle, actionLabel, onAction, action, children, style }) {
  return (
    <NeoBox style={style} contentStyle={styles.panel}>
      <View style={styles.heading}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{title}</Text>
          {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
        {action ||
          (actionLabel && (
            <Pressable onPress={onAction} hitSlop={8}>
              <Text style={styles.link}>{actionLabel}</Text>
            </Pressable>
          ))}
      </View>
      {children}
    </NeoBox>
  );
}

const styles = StyleSheet.create({
  panel: { padding: 13 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  title: { fontFamily: fonts.title, fontSize: 19, lineHeight: 22, color: colors.ink },
  subtitle: { fontFamily: fonts.semi, fontSize: 11, color: colors.muted, marginTop: 4, lineHeight: 14 },
  link: { fontFamily: fonts.bold, fontSize: 12, color: '#665778', paddingVertical: 9 },
});
