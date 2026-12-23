import { IconButton as styles } from '../../styles/shell';
import React from 'react';
import { Text } from 'react-native';
import NeoBox from './NeoBox';

export default function IconButton({ children, onPress, label, size = 39, style = undefined }) {
  return (
    <NeoBox
      offset={2}
      radius={12}
      borderWidth={2}
      onPress={onPress}
      accessibilityLabel={label}
      style={style}
      contentStyle={[styles.frame, { width: size, height: size }]}
    >
      {typeof children === 'string' ? <Text style={styles.emoji}>{children}</Text> : children}
    </NeoBox>
  );
}
