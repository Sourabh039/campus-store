import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { brand } from './colors';
import LinkUpLoader from './LinkUpLoader';
import useReduceMotion from './useReduceMotion';

/**
 * Full-screen green loader with the Link up animation, the wordmark and a sliding bar.
 * Use it while the app starts (checking login, loading the first data).
 *
 * if (!ready) return <FullScreenLoader />;
 * <FullScreenLoader message="Posting your listing…" />
 */
export default function FullScreenLoader({ message = 'Finding deals on your campus…', showWordmark = true, style }) {
  const bar = useRef(new Animated.Value(0)).current;
  const reduce = useReduceMotion();
  const TRACK = 120;
  const BAR = 48;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.timing(bar, {
        toValue: 1,
        duration: reduce ? 2400 : 1600,
        easing: Easing.bezier(0.65, 0, 0.35, 1),
        useNativeDriver: true,
      })
    );
    anim.start();
    return () => anim.stop();
  }, [bar, reduce]);

  const translateX = bar.interpolate({ inputRange: [0, 1], outputRange: [-BAR, TRACK] });

  return (
    <View
      style={[styles.screen, style]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={message || 'Loading'}
      accessibilityLiveRegion="polite"
    >
      <LinkUpLoader size={120} onDark />
      {showWordmark && (
        <Text style={styles.wordmark}>
          campus<Text style={styles.wordmarkStore}>store</Text>
        </Text>
      )}
      <View style={styles.bottom}>
        <View style={[styles.track, { width: TRACK }]}>
          <Animated.View style={[styles.bar, { width: BAR, transform: [{ translateX }] }]} />
        </View>
        {message ? <Text style={styles.message}>{message}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: brand.green, alignItems: 'center', justifyContent: 'center' },
  wordmark: { marginTop: 28, fontFamily: 'SpaceGrotesk-Bold', fontSize: 30, letterSpacing: -1.2, color: brand.white },
  wordmarkStore: { fontFamily: 'SpaceGrotesk-Medium', color: brand.lime },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 72, alignItems: 'center' },
  track: { height: 4, borderRadius: 2, backgroundColor: brand.green700, overflow: 'hidden' },
  bar: { height: 4, borderRadius: 2, backgroundColor: brand.lime },
  message: { marginTop: 14, fontFamily: 'SpaceGrotesk-Medium', fontSize: 14, color: brand.onGreenMuted },
});
