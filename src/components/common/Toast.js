import { Toast as styles } from '../../styles/shell';
import React, { useEffect, useImperativeHandle, useState } from 'react';
import { Animated, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';


/** `message` changes → fade in, then fade out after 2.2s. `tick` retriggers identical messages. */
export default function Toast({ ref }) {
  const [{ message, tick }, setToast] = useState({ message: '', tick: 0 });
  useImperativeHandle(ref, () => next => setToast(state => ({ message: next, tick: state.tick + 1 })), []);
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!message) return;
    Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    const t = setTimeout(
      () => Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(),
      2200
    );
    return () => { clearTimeout(t); opacity.stopAnimation(); };
  }, [message, tick, opacity]);

  return (
    <SafeAreaView edges={['bottom']} pointerEvents="none" style={styles.wrap}>
      <Animated.View style={[styles.toast, { opacity, transform: [{ translateY: opacity.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>
        <Text accessibilityLiveRegion="polite" style={styles.text}>{message}</Text>
      </Animated.View>
    </SafeAreaView>
  );
}
