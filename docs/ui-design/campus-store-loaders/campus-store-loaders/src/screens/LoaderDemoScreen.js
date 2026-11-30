// Optional: a screen that shows every loader, so you can check them on your phone.
// Add it to your navigator temporarily, open it, then remove it.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  ChasingCs,
  DrawOnLoader,
  LinkUpLoader,
  LoadingButton,
  ProductGridSkeleton,
  ChatRowSkeleton,
  loaderColors as c,
} from '../components/loaders';

export default function LoaderDemoScreen() {
  const [loading, setLoading] = useState(false);

  const fakeRequest = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 2500);
  };

  return (
    <ScrollView style={{ backgroundColor: c.cream }} contentContainerStyle={styles.page}>
      <Text style={styles.h}>Link up (main loader)</Text>
      <View style={[styles.stage, { backgroundColor: c.green }]}>
        <LinkUpLoader />
      </View>
      <View style={[styles.stage, { backgroundColor: c.white }]}>
        <LinkUpLoader onDark={false} size={90} />
      </View>

      <Text style={styles.h}>Chasing Cs</Text>
      <View style={[styles.stage, styles.row, { backgroundColor: c.white }]}>
        <ChasingCs size={56} />
        <ChasingCs size={36} />
        <ChasingCs size={22} />
      </View>

      <Text style={styles.h}>Draw on</Text>
      <View style={[styles.stage, { backgroundColor: '#EEF6D9' }]}>
        <DrawOnLoader />
      </View>

      <Text style={styles.h}>Buttons (tap them)</Text>
      <LoadingButton title="Log in" loading={loading} onPress={fakeRequest} />
      <LoadingButton title="Post listing" loader="spinner" loadingText="Posting…" loading={loading} onPress={fakeRequest} style={styles.mt} />
      <LoadingButton title="Send" variant="secondary" loading={loading} onPress={fakeRequest} style={styles.mt} />

      <Text style={styles.h}>Skeletons</Text>
      <ProductGridSkeleton />
      <ChatRowSkeleton />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 60 },
  h: { fontFamily: 'SpaceGrotesk-Bold', fontSize: 18, color: '#10241C', marginTop: 24, marginBottom: 12 },
  stage: { height: 160, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-evenly' },
  mt: { marginTop: 12 },
});
