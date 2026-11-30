import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { brand } from './colors';
import LoadingDots from './LoadingDots';
import ChasingCs from './ChasingCs';

/**
 * A primary/secondary button that shows a loader while `loading` is true.
 * It can't be pressed again while loading.
 *
 * <LoadingButton title="Log in" loading={isLoggingIn} onPress={login} />
 * <LoadingButton title="Post listing" loadingText="Posting…" loader="spinner" loading={posting} onPress={post} />
 * <LoadingButton title="Send" variant="secondary" loading={sending} onPress={send} />
 */
export default function LoadingButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary', // 'primary' (green) | 'secondary' (white with green border)
  loader = 'dots', // 'dots' | 'spinner'
  loadingText, // optional text next to the spinner, e.g. "Posting…"
  fontFamily = 'SpaceGrotesk-Bold',
  style,
}) {
  const primary = variant === 'primary';
  const textColor = primary ? brand.white : brand.green;

  let content;
  if (!loading) {
    content = <Text style={[styles.label, { color: textColor, fontFamily }]}>{title}</Text>;
  } else if (loader === 'spinner') {
    content = (
      <View style={styles.row}>
        <ChasingCs
          size={20}
          color={primary ? brand.white : brand.green}
          accentColor={brand.lime}
          trackColor={primary ? 'rgba(255,255,255,0.2)' : brand.track}
        />
        {loadingText ? <Text style={[styles.label, { color: textColor, fontFamily, marginLeft: 10 }]}>{loadingText}</Text> : null}
      </View>
    );
  } else {
    content = <LoadingDots color={primary ? brand.lime : brand.green} />;
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={loading ? `${title}, loading` : title}
      accessibilityState={{ busy: loading, disabled: disabled || loading }}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.secondary,
        pressed && !loading && { opacity: 0.85 },
        disabled && !loading && { opacity: 0.5 },
        style,
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  primary: { backgroundColor: brand.green },
  secondary: { backgroundColor: brand.white, borderWidth: 1.5, borderColor: brand.green },
  row: { flexDirection: 'row', alignItems: 'center' },
  // No fontWeight here: the font file is already bold, and Android ignores
  // custom fonts when a weight is also set.
  label: { fontSize: 16 },
});
