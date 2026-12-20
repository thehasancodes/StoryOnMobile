import React from 'react';
import { Text } from 'react-native';
import NeoBox from './NeoBox';

export default function IconButton({ children, onPress, label, size = 39, style }) {
  return (
    <NeoBox
      offset={2}
      radius={12}
      borderWidth={2}
      onPress={onPress}
      accessibilityLabel={label}
      style={style}
      contentStyle={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      {typeof children === 'string' ? <Text style={{ fontSize: 18 }}>{children}</Text> : children}
    </NeoBox>
  );
}
