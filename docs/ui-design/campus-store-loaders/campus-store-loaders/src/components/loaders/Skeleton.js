import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { brand } from './colors';
import useReduceMotion from './useReduceMotion';

/**
 * A grey placeholder block with a moving shine. Build any loading layout from these.
 *
 * <SkeletonBox width={120} height={14} />
 * <SkeletonBox width="70%" height={12} radius={6} />
 */
export function SkeletonBox({ width = '100%', height = 14, radius = 6, color = brand.skeleton, style }) {
  const [w, setW] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const reduce = useReduceMotion();

  useEffect(() => {
    const anim = Animated.loop(
      Animated.timing(x, { toValue: 1, duration: reduce ? 2800 : 1400, easing: Easing.inOut(Easing.ease), useNativeDriver: true })
    );
    anim.start();
    return () => anim.stop();
  }, [x, reduce]);

  const translateX = x.interpolate({ inputRange: [0, 1], outputRange: [-w, w] });

  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[{ width, height, borderRadius: radius, backgroundColor: color, overflow: 'hidden' }, style]}
    >
      {w > 0 && (
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX }] }]}>
          <Svg width={w} height={height}>
            <Defs>
              <LinearGradient id="shine" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.7" />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width={w} height={height} fill="url(#shine)" />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}

/** Placeholder for one ProductCard (same size and shape as the real card). */
export function ProductCardSkeleton({ style }) {
  return (
    <View style={[styles.card, style]}>
      <SkeletonBox height={128} radius={0} color={brand.skeletonImage} />
      <View style={styles.cardBody}>
        <SkeletonBox width={56} height={16} />
        <SkeletonBox height={12} style={styles.mt8} />
        <SkeletonBox width="70%" height={12} style={styles.mt8} />
        <SkeletonBox width="50%" height={10} radius={5} style={styles.mt10} />
      </View>
    </View>
  );
}

/**
 * Placeholder grid for the Home feed: 2 columns of ProductCardSkeleton.
 * Show it instead of the FlatList while the first page of listings loads.
 *
 * {loading ? <ProductGridSkeleton /> : <FlatList ... />}
 */
export function ProductGridSkeleton({ count = 4, style }) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading listings"
      style={[styles.grid, style]}
    >
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} style={styles.gridItem} />
      ))}
    </View>
  );
}

/** Placeholder for one row in the Chats list. */
export function ChatRowSkeleton({ style }) {
  return (
    <View style={[styles.chatRow, style]}>
      <SkeletonBox width={48} height={48} radius={24} />
      <View style={styles.chatText}>
        <SkeletonBox width="45%" height={14} />
        <SkeletonBox width="70%" height={11} style={styles.mt8} />
        <SkeletonBox width="85%" height={11} style={styles.mt8} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: brand.white, borderWidth: 1, borderColor: brand.track, borderRadius: 16, overflow: 'hidden' },
  cardBody: { padding: 12 },
  mt8: { marginTop: 8 },
  mt10: { marginTop: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gridItem: { width: '48.4%', marginBottom: 12 },
  chatRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 8 },
  chatText: { flex: 1, marginLeft: 12 },
});
