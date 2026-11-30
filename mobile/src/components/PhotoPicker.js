// PhotoPicker: the "Photos" row on Sell / Edit (FR-3.1: 1-5 photos).
// "Add photo" asks: take a photo with the camera, or choose from the gallery.
// The first photo is the cover. Each photo has an x to remove it.
//   <PhotoPicker photos={photos} onChange={setPhotos} max={5} />
// Each new photo is { uri, name, type } - exactly what the upload needs.
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Feather from '@expo/vector-icons/Feather';
import { fonts, font, makeStyles, radius, useAppTheme } from '../theme';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Turn what the picker gives us into { uri, name, type } for the upload.
// Also used by Edit profile for the profile photo.
export function toPhoto(asset) {
  let type = asset.mimeType;
  if (!ALLOWED_TYPES.includes(type)) {
    // Some phones don't say the type; guess from the file ending, default JPEG.
    const lower = (asset.fileName || asset.uri).toLowerCase();
    type = lower.endsWith('.png') ? 'image/png' : lower.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
  }
  const ending = type.split('/')[1].replace('jpeg', 'jpg');
  return { uri: asset.uri, name: `photo-${Date.now()}-${Math.round(Math.random() * 1e6)}.${ending}`, type };
}

export default function PhotoPicker({ photos, onChange, max = 5 }) {
  const t = useAppTheme();
  const styles = useStyles();
  const spaceLeft = max - photos.length;

  // quality 0.7 makes photos much smaller (faster upload, under the 5 MB limit)
  // with no visible difference on a phone screen.
  async function chooseFromGallery() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: spaceLeft,
      quality: 0.7,
    });
    if (!result.canceled) {
      onChange([...photos, ...result.assets.map(toPhoto)].slice(0, max));
    }
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Camera not allowed', 'Allow camera access in your phone settings to take a photo.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!result.canceled) {
      onChange([...photos, toPhoto(result.assets[0])].slice(0, max));
    }
  }

  function handleAdd() {
    Alert.alert('Add a photo', 'Where should the photo come from?', [
      { text: 'Take photo', onPress: takePhoto },
      { text: 'Choose from gallery', onPress: chooseFromGallery },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  function remove(index) {
    onChange(photos.filter((_, i) => i !== index));
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>Photos</Text>
        <Text style={styles.count}>
          {photos.length} of {max} added
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {spaceLeft > 0 && (
          <Pressable
            onPress={handleAdd}
            style={({ pressed }) => [styles.tile, styles.addTile, pressed && styles.addPressed]}
            accessibilityRole="button"
            accessibilityLabel="Add photo"
          >
            <Feather name="camera" size={22} color={t.link} />
            <Text style={styles.addText}>Add photo</Text>
          </Pressable>
        )}

        {photos.map((photo, index) => (
          <View key={photo.uri} style={styles.tile}>
            <Image source={{ uri: photo.uri }} style={styles.image} />
            {index === 0 && <Text style={styles.cover}>Cover</Text>}
            <Pressable
              onPress={() => remove(index)}
              style={styles.remove}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Remove photo ${index + 1}`}
            >
              <Feather name="x" size={14} color="#FFFFFF" />
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { gap: 8 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  label: { fontSize: font.small, fontFamily: fonts.medium, color: t.text },
  count: { fontSize: 12, fontFamily: fonts.regular, color: t.textMuted },
  row: { gap: 10 },
  tile: { width: 84, height: 84, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: t.accentTint },
  addTile: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: t.primary,
    backgroundColor: t.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addPressed: { backgroundColor: t.accentTint },
  addText: { fontSize: font.tiny, fontFamily: fonts.bold, color: t.link },
  image: { width: '100%', height: '100%' },
  // Lime "Cover" badge with dark-green text
  cover: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    fontSize: 10,
    fontFamily: fonts.bold,
    color: t.onAccent,
    backgroundColor: t.accent,
    borderRadius: radius.pill,
    overflow: 'hidden',
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  remove: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(6, 38, 28, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
