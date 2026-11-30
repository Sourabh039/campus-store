import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { brand, LEFT_C, RIGHT_C, LOGO_RATIO, LOGO_VIEWBOX } from './colors';
import useReduceMotion from './useReduceMotion';

/**
 * Link up — the main loader. The two Cs of the logo slide apart and lock back together.
 *
 * <LinkUpLoader />                 // white + lime, for green/dark backgrounds
 * <LinkUpLoader onDark={false} />  // green + lime, for light backgrounds
 */
export default function LinkUpLoader({ size = 120, onDark = true, style }) {
  const progress = useRef(new Animated.Value(0)).current; // 0 = apart, 1 = joined
  const reduce = useReduceMotion();
  const k = reduce ? 1.5 : 1;

  useEffect(() => {
    const ease = Easing.bezier(0.65, 0, 0.35, 1);
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, { toValue: 1, duration: 640 * k, easing: ease, useNativeDriver: true }),
        Animated.delay(400 * k),
        Animated.timing(progress, { toValue: 0, duration: 560 * k, easing: ease, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [progress, k]);

  const height = size * LOGO_RATIO;
  const shift = 14 * (size / 90); // 14 logo units, in pixels
  const opacity = progress.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });
  const leftX = progress.interpolate({ inputRange: [0, 1], outputRange: [-shift, 0] });
  const rightX = progress.interpolate({ inputRange: [0, 1], outputRange: [shift, 0] });
  const leftColor = onDark ? brand.white : brand.green;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={[{ width: size, height }, style]}
    >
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
    </View>
  );
}
