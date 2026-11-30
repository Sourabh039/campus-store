import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { brand } from './colors';
import useReduceMotion from './useReduceMotion';

/**
 * Three bouncing dots. Used inside buttons while they work.
 *
 * <LoadingDots />                     // lime dots, for green buttons
 * <LoadingDots color="#0B3D2E" />     // green dots, for white/outline buttons
 */
export default function LoadingDots({ color = brand.lime, size = 8, gap = 7, style }) {
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const reduce = useReduceMotion();

  useEffect(() => {
    const k = reduce ? 1.6 : 1;
    const ease = Easing.inOut(Easing.ease);
    const anims = dots.map((v, i) =>
      Animated.sequence([
        Animated.delay(i * 150 * k),
        Animated.loop(
          Animated.sequence([
            Animated.timing(v, { toValue: 1, duration: 400 * k, easing: ease, useNativeDriver: true }),
            Animated.timing(v, { toValue: 0, duration: 400 * k, easing: ease, useNativeDriver: true }),
            Animated.delay(200 * k),
          ])
        ),
      ])
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, [dots, reduce]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={[{ flexDirection: 'row', alignItems: 'center', height: size + 6 }, style]}
    >
      {dots.map((v, i) => (
        <Animated.View
          key={i}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            marginLeft: i === 0 ? 0 : gap,
            backgroundColor: color,
            opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }),
            transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) }],
          }}
        />
      ))}
    </View>
  );
}
