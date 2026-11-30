import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { brand } from './colors';
import useReduceMotion from './useReduceMotion';
import { useAppTheme } from '../../theme';

/**
 * Chasing Cs — a green and a lime arc spinning round a ring.
 * For pull to refresh, "loading more", and small inline waits.
 *
 * <ChasingCs />                                   // 40 px, green + lime on a light track
 * <ChasingCs size={20} />                         // small, e.g. next to text
 * <ChasingCs size={20} color="#FFFFFF" trackColor="rgba(255,255,255,0.2)" />  // inside a green button
 */
export default function ChasingCs({ size = 40, color, accentColor = brand.lime, trackColor, style }) {
  // Campus Store change: default colours follow light / dark mode.
  const t = useAppTheme();
  color = color || (t.mode === 'dark' ? t.text : brand.green);
  trackColor = trackColor || t.border;
  const spin = useRef(new Animated.Value(0)).current;
  const reduce = useReduceMotion();

  useEffect(() => {
    const anim = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: reduce ? 1600 : 900, easing: Easing.linear, useNativeDriver: true })
    );
    anim.start();
    return () => anim.stop();
  }, [spin, reduce]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  // Thicker stroke at small sizes so it stays visible
  const sw = size <= 24 ? 7 : size <= 40 ? 6 : 5;
  const dash = [34, 85.4]; // arc length, gap (circumference of r=19 is 119.4)

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={[{ width: size, height: size }, style]}
    >
      <Svg width={size} height={size} viewBox="0 0 48 48" style={StyleSheet.absoluteFill}>
        <Circle cx={24} cy={24} r={19} fill="none" stroke={trackColor} strokeWidth={sw} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate }] }]}>
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Circle cx={24} cy={24} r={19} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeDasharray={dash} />
          <Circle
            cx={24}
            cy={24}
            r={19}
            fill="none"
            stroke={accentColor}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeDasharray={dash}
            rotation={180}
            origin="24, 24"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}
