import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { brand, LEFT_C, RIGHT_C, LOGO_RATIO, LOGO_VIEWBOX } from './colors';
import useReduceMotion from './useReduceMotion';

/**
 * Link up — the main loader. One loop:
 *   1. the two Cs of the logo slide together and LINK,
 *   2. the linked pair SPINS one full turn,
 *   3. they slide apart again ... and repeat.
 * (Campus Store change: the spin was added to the brand kit's original slide-only animation.)
 *
 * <LinkUpLoader />                 // white + lime, for green/dark backgrounds
 * <LinkUpLoader onDark={false} />  // green + lime, for light backgrounds
 */
export default function LinkUpLoader({ size = 120, onDark = true, style }) {
  const join = useRef(new Animated.Value(0)).current; // 0 = apart, 1 = linked
  const spin = useRef(new Animated.Value(0)).current; // 0 -> 1 = one full turn
  const reduce = useReduceMotion();
  const k = reduce ? 1.5 : 1; // "Reduce motion" on: everything a bit slower

  useEffect(() => {
    const ease = Easing.bezier(0.65, 0, 0.35, 1); // slow start, fast middle, slow end
    const anim = Animated.loop(
      Animated.sequence([
        // 1. slide together and link
        Animated.timing(join, { toValue: 1, duration: 560 * k, easing: ease, useNativeDriver: true }),
        Animated.delay(120 * k),
        // 2. spin one full turn while linked
        Animated.timing(spin, { toValue: 1, duration: 900 * k, easing: ease, useNativeDriver: true }),
        Animated.delay(160 * k),
        // 3. slide apart
        Animated.timing(join, { toValue: 0, duration: 480 * k, easing: ease, useNativeDriver: true }),
        Animated.delay(120 * k),
      ])
      // At the start of each loop the values jump back to 0.
      // For the spin that is invisible: 360° looks exactly like 0°.
    );
    anim.start();
    return () => anim.stop();
  }, [join, spin, k]);

  const height = size * LOGO_RATIO;
  // The logo is wider than tall; half way through the turn it stands up to `size` tall.
  // This much space above and below stops it touching nearby text while it spins.
  const spinRoom = (size - height) / 2;
  const shift = 14 * (size / 90); // 14 logo units, in pixels
  const opacity = join.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });
  const leftX = join.interpolate({ inputRange: [0, 1], outputRange: [-shift, 0] });
  const rightX = join.interpolate({ inputRange: [0, 1], outputRange: [shift, 0] });
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  // A small "breath" while spinning, so the turn feels alive
  const scale = spin.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.92, 1] });
  const leftColor = onDark ? brand.white : brand.green;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={[{ width: size, height, marginVertical: spinRoom }, style]}
    >
      {/* This outer layer spins both Cs together, around the centre of the logo */}
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate }, { scale }] }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity, transform: [{ translateX: leftX }] }]}>
          <Svg width={size} height={height} viewBox={LOGO_VIEWBOX}>
            <Path d={LEFT_C} fill="none" stroke={leftColor} strokeWidth={14} strokeLinecap="round" />
          </Svg>
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity, transform: [{ translateX: rightX }] }]}>
          <Svg width={size} height={height} viewBox={LOGO_VIEWBOX}>
            <Path d={RIGHT_C} fill="none" stroke={brand.lime} strokeWidth={14} strokeLinecap="round" />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}
