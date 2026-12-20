import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme';

/** `message` changes → fade in, then fade out after 2.2s. `tick` retriggers identical messages. */
export default function Toast({ message, tick }) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!message) return;
    Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    const t = setTimeout(
      () => Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(),
      2200
    );
    return () => clearTimeout(t);
  }, [message, tick]);

  return (
    <SafeAreaView edges={['bottom']} pointerEvents="none" style={styles.wrap}>
      <Animated.View style={[styles.toast, { opacity, transform: [{ translateY: opacity.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>
        <Text style={styles.text}>{message}</Text>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, bottom: 18, zIndex: 30 },
  toast: { backgroundColor: colors.ink, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 15 },
  text: { color: '#fff', fontFamily: fonts.semi, fontSize: 13, textAlign: 'center' },
});
