import React from 'react';
import { View, Pressable } from 'react-native';
import { boxStyles } from '../../styles/shell';
import { colors } from '../../styles/theme';

/**
 * Neo-brutalist box with a hard offset shadow.
 * Draw the shadow as a sibling so its shape is identical on Android and iOS.
 *
 * style        -> outer wrapper (margins, flex, width)
 * contentStyle -> the visible box (padding, layout)
 */
export default function NeoBox({
  children,
  style = undefined,
  contentStyle = undefined,
  offset = 4,
  radius = 19,
  borderWidth = 2.5,
  backgroundColor = colors.white,
  shadowColor = colors.ink,
  onPress = undefined,
  disabled = false,
  accessibilityLabel = undefined,
  accessibilityRole = undefined,
}) {
  const { box, shadow, margin, pressedStyle } = boxStyles(offset, radius, borderWidth, backgroundColor, shadowColor);

  return (
    <View style={[margin, style]}>
      <View
        pointerEvents="none"
        style={shadow}
      />
      {onPress ? (
        <Pressable
          onPress={onPress}
          disabled={disabled}
          accessibilityState={{ disabled }}
          hitSlop={3}
          accessibilityLabel={accessibilityLabel}
          accessibilityRole={accessibilityRole || 'button'}
          style={({ pressed }) => [
            box,
            contentStyle,
            pressed && pressedStyle,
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
