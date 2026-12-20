import React from 'react';
import { View, Pressable } from 'react-native';
import { colors } from '../theme';

/**
 * Neo-brutalist box with a hard offset shadow.
 * React Native can't do a solid, zero-blur colored shadow on Android,
 * so we draw the shadow as a sibling View behind the content.
 *
 * style        -> outer wrapper (margins, flex, width)
 * contentStyle -> the visible box (padding, layout)
 */
export default function NeoBox({
  children,
  style,
  contentStyle,
  offset = 4,
  radius = 19,
  borderWidth = 2.5,
  backgroundColor = '#fff',
  shadowColor = colors.ink,
  onPress,
  accessibilityLabel,
  accessibilityRole,
}) {
  const box = {
    backgroundColor,
    borderWidth,
    borderColor: colors.ink,
    borderRadius: radius,
  };

  return (
    <View style={[{ marginRight: offset, marginBottom: offset }, style]}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: offset,
          left: offset,
          right: -offset,
          bottom: -offset,
          backgroundColor: shadowColor,
          borderRadius: radius,
        }}
      />
      {onPress ? (
        <Pressable
          onPress={onPress}
          accessibilityLabel={accessibilityLabel}
          accessibilityRole={accessibilityRole || 'button'}
          style={({ pressed }) => [
            box,
            contentStyle,
            pressed && { transform: [{ translateX: offset / 2 }, { translateY: offset / 2 }] },
          ]}
        >
          {children}
        </Pressable>
      ) : (
        <View style={[box, contentStyle]}>{children}</View>
      )}
    </View>
  );
}
