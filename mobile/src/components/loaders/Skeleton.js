import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { brand } from './colors';
import useReduceMotion from './useReduceMotion';
import { useAppTheme } from '../../theme';

// Campus Store change: skeleton colours follow light / dark mode.
function useSkeletonColors() {
  const t = useAppTheme();
  const dark = t.mode === 'dark';
  return {
    block: dark ? t.surfaceAlt : brand.skeleton,
    image: dark ? '#1D3328' : brand.skeletonImage,
    shine: dark ? 0.08 : 0.7, // how bright the moving shine is
    card: t.surface,
    border: t.border,
  };
}

/**
 * A grey placeholder block with a moving shine. Build any loading layout from these.
 *
 * <SkeletonBox width={120} height={14} />
 * <SkeletonBox width="70%" height={12} radius={6} />
 */
export function SkeletonBox({ width = '100%', height = 14, radius = 6, color, style }) {
  const c = useSkeletonColors();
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
      style={[{ width, height, borderRadius: radius, backgroundColor: color || c.block, overflow: 'hidden' }, style]}
    >
      {w > 0 && (
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX }] }]}>
          <Svg width={w} height={height}>
            <Defs>
              <LinearGradient id="shine" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={c.shine} />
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
  const c = useSkeletonColors();
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }, style]}>
      <SkeletonBox height={128} radius={0} color={c.image} />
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

/**
 * Campus Store addition: placeholder for one listing card in Profile > My listings
 * (photo, title, price, meta, and the row of 3 buttons).
 */
export function ListingRowSkeleton({ style }) {
  const c = useSkeletonColors();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading your listings"
      style={[styles.listingCard, { backgroundColor: c.card, borderColor: c.border }, style]}
    >
      <View style={styles.listingRow}>
        <SkeletonBox width={64} height={64} radius={12} color={c.image} />
        <View style={styles.chatText}>
          <SkeletonBox width="70%" height={14} />
          <SkeletonBox width={60} height={14} style={styles.mt8} />
          <SkeletonBox width="50%" height={10} radius={5} style={styles.mt8} />
        </View>
      </View>
      <View style={styles.buttonsRow}>
        {/* width 0 + flex 1 = the three share the row equally */}
        <SkeletonBox width={0} height={40} radius={10} style={styles.flex} />
        <SkeletonBox width={0} height={40} radius={10} style={styles.flex} />
        <SkeletonBox width={0} height={40} radius={10} style={styles.flex} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  cardBody: { padding: 12 },
  mt8: { marginTop: 8 },
  mt10: { marginTop: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gridItem: { width: '48.4%', marginBottom: 12 },
  chatRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 8 },
  chatText: { flex: 1, marginLeft: 12 },
  listingCard: { borderWidth: 1, borderRadius: 16, padding: 12, gap: 12 },
  listingRow: { flexDirection: 'row', alignItems: 'center' },
  buttonsRow: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1 },
});
