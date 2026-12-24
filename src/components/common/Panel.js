import { Panel as styles } from '../../styles/shell';
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import NeoBox from './NeoBox';

/** Shared card with a heading, subtitle and optional right-side action. */
export default function Panel({ title, subtitle = "", actionLabel = "", onAction = undefined, action = null, children, fill = false, style = undefined }) {
  return (
    <NeoBox style={[fill && styles.flex, style]} contentStyle={[styles.panel, fill && styles.flex]}>
      <View style={styles.heading}>
        <View style={styles.flex}>
          <Text style={styles.title}>{title}</Text>
          {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
        {action ||
          (actionLabel && (
            <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
              <Text style={styles.link}>{actionLabel}</Text>
            </Pressable>
          ))}
      </View>
      {children}
    </NeoBox>
  );
}
