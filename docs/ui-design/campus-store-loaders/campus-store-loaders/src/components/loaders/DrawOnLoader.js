import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { brand, C_LENGTH, LEFT_C, RIGHT_C, LOGO_RATIO, LOGO_VIEWBOX } from './colors';
import useReduceMotion from './useReduceMotion';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * Draw on — the logo draws itself over a faint outline, then wipes away.
 * For posting a listing or uploading photos.
 *
 * <DrawOnLoader />                                  // for light backgrounds
 * <DrawOnLoader color="#FFFFFF" accentColor="#9BD41F" ghostColor="rgba(255,255,255,0.15)" />  // on green
 */
export default function DrawOnLoader({
  size = 120,
  color = brand.green,
  accentColor = brand.limeDeep,
  ghostColor = 'rgba(11, 61, 46, 0.1)',
  style,
}) {
  const left = useRef(new Animated.Value(0)).current;
  const right = useRef(new Animated.Value(0)).current;
  const reduce = useReduceMotion();

  useEffect(() => {
    const duration = reduce ? 3000 : 2000;
    const ease = Easing.bezier(0.65, 0, 0.35, 1);
    // strokeDashoffset can't use the native driver, so this one runs in JS
    const loopOf = (v) =>
      Animated.loop(Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: false }));
    const a = loopOf(left);
    const b = Animated.sequence([Animated.delay(180), loopOf(right)]);
    a.start();
    b.start();
    return () => {
      a.stop();
      b.stop();
    };
  }, [left, right, reduce]);

  // Dash pattern [L, L] repeats every 2L. Offset 3L = hidden, 2L = fully drawn, L = wiped away.
  const L = C_LENGTH;
  const offsetFor = (v) =>
    v.interpolate({ inputRange: [0, 0.45, 0.7, 1], outputRange: [3 * L, 2 * L, 2 * L, L], easing: Easing.bezier(0.65, 0, 0.35, 1) });

  const height = size * LOGO_RATIO;
  const common = { fill: 'none', strokeWidth: 14, strokeLinecap: 'round' };

  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading" style={[{ width: size, height }, style]}>
      <Svg width={size} height={height} viewBox={LOGO_VIEWBOX}>
        <Path d={LEFT_C} stroke={ghostColor} {...common} />
        <Path d={RIGHT_C} stroke={ghostColor} {...common} />
        <AnimatedPath d={LEFT_C} stroke={color} strokeDasharray={[L, L]} strokeDashoffset={offsetFor(left)} {...common} />
        <AnimatedPath d={RIGHT_C} stroke={accentColor} strokeDasharray={[L, L]} strokeDashoffset={offsetFor(right)} {...common} />
      </Svg>
    </View>
  );
}
