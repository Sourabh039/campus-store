// EDIT PROFILE  ->  route "/edit-profile"  (from Profile > Edit profile)
// FR-2.1 change name, photo, phone, hostel, department, year.
// The photo is saved as soon as you pick it; the other fields when you tap Save.
// Email can't be changed (it's how you log in).
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Feather from '@expo/vector-icons/Feather';
import ScreenHeader from '../components/ScreenHeader';
import Avatar from '../components/Avatar';
import TextField from '../components/TextField';
import Chip from '../components/Chip';
import Button from '../components/Button';
import { toPhoto } from '../components/PhotoPicker';
import { DrawOnLoader } from '../components/loaders';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { removeProfilePhoto, updateProfile, uploadProfilePhoto } from '../services/profile';
import { fonts, font, makeStyles, radius, spacing, useAppTheme } from '../theme';

const YEARS = [1, 2, 3, 4];

export default function EditProfileScreen() {
  const router = useRouter();
  const t = useAppTheme();
  const styles = useStyles();
  const { user, updateUser } = useAuth();

  // Start with the current values.
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [department, setDepartment] = useState(user.department || '');
  const [year, setYear] = useState(user.year || null);
  const [hostel, setHostel] = useState(user.hostel || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  // ---- Photo ----
  async function savePhoto(asset) {
    setPhotoBusy(true);
    try {
      updateUser(await uploadProfilePhoto(toPhoto(asset)));
    } catch (err) {
      Alert.alert('Photo not saved', getErrorMessage(err));
    } finally {
      setPhotoBusy(false);
    }
  }

  async function chooseFromGallery() {
    // allowsEditing + aspect [1, 1] = the user crops a square, which fits the round avatar.
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!result.canceled) savePhoto(result.assets[0]);
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Camera not allowed', 'Allow camera access in your phone settings to take a photo.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!result.canceled) savePhoto(result.assets[0]);
  }

  async function deletePhoto() {
    setPhotoBusy(true);
    try {
      updateUser(await removeProfilePhoto());
    } catch (err) {
      Alert.alert('Could not remove photo', getErrorMessage(err));
    } finally {
      setPhotoBusy(false);
    }
  }

  function openPhotoMenu() {
    const options = [
      { text: 'Take photo', onPress: takePhoto },
      { text: 'Choose from gallery', onPress: chooseFromGallery },
    ];
    if (user.profile_image) options.push({ text: 'Remove photo', style: 'destructive', onPress: deletePhoto });
    options.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Profile photo', null, options);
  }

  // ---- Details ----
  // Same rules as the server, so mistakes show straight away.
  function checkForm() {
    if (!name.trim() || !phone.trim() || !department.trim() || !year) return 'Name, phone, department and year are required.';
    if (!/^[0-9]{10}$/.test(phone.trim())) return 'Phone number must be 10 digits.';
    return '';
  }

  async function save() {
    const problem = checkForm();
    setError(problem);
    if (problem) return;
    setSaving(true);
    try {
      const saved = await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        department: department.trim(),
        year,
        hostel: hostel.trim(),
      });
      updateUser(saved);
      router.back();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScreenHeader title="Edit profile" onClose={() => router.back()} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* Photo: tap to change */}
          <Pressable style={styles.photoBlock} onPress={openPhotoMenu} disabled={photoBusy} accessibilityRole="button" accessibilityLabel="Change profile photo">
            <View>
              <Avatar name={user.name} imagePath={user.profile_image} size={96} />
              <View style={styles.cameraBadge}>
                <Feather name="camera" size={16} color={t.onAccent} />
              </View>
            </View>
            <Text style={styles.photoText}>{user.profile_image ? 'Change photo' : 'Add a photo'}</Text>
          </Pressable>

          <View style={styles.card}>
            <TextField label="Full name" value={name} onChangeText={setName} autoComplete="name" maxLength={100} />
            <View style={styles.readOnly}>
              <Text style={styles.label}>Email</Text>
              <Text style={styles.readOnlyValue}>{user.email}</Text>
              <Text style={styles.hint}>Your login email can't be changed.</Text>
            </View>
            <TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="number-pad" maxLength={10} />
            <TextField label="Department" placeholder="e.g. Computer Science" value={department} onChangeText={setDepartment} maxLength={100} />
            <View style={styles.yearBlock}>
              <Text style={styles.label}>Year</Text>
              <View style={styles.chipRow}>
                {YEARS.map((y) => (
                  <Chip key={y} label={String(y)} selected={year === y} onPress={() => setYear(y)} />
                ))}
              </View>
            </View>
            <TextField label="Hostel (optional)" placeholder="e.g. Block C" value={hostel} onChangeText={setHostel} maxLength={100} />
            <Text style={styles.hint}>Other students see your name, photo, department, year and hostel. Never your email or phone.</Text>

            {!!error && <Text style={styles.error}>{error}</Text>}
            <Button title="Save changes" onPress={save} loading={saving} loadingText="Saving…" />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* While a photo uploads: the brand "drawing" loader on top */}
      <Modal visible={photoBusy} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.overlay} accessibilityViewIsModal>
          <View style={styles.overlayCard}>
            {t.mode === 'dark' ? (
              <DrawOnLoader size={72} color="#FFFFFF" accentColor={t.accent} ghostColor="rgba(255,255,255,0.15)" />
            ) : (
              <DrawOnLoader size={72} />
            )}
            <Text style={styles.overlayText}>Saving photo…</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.background },
  flex: { flex: 1 },
  content: { padding: spacing.xl, paddingBottom: spacing.xxl * 2, gap: spacing.xl },
  photoBlock: { alignItems: 'center', gap: spacing.sm },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: t.accent,
    borderWidth: 3,
    borderColor: t.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoText: { fontSize: 14, fontFamily: fonts.bold, color: t.link },
  card: {
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.border,
    borderRadius: radius.xxl,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  readOnly: { gap: 4 },
  readOnlyValue: { fontSize: font.body, fontFamily: fonts.regular, color: t.textMuted },
  label: { fontSize: font.small, fontFamily: fonts.medium, color: t.text },
  hint: { fontSize: 12, lineHeight: 17, fontFamily: fonts.regular, color: t.textMuted },
  yearBlock: { gap: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  error: { fontSize: font.small, lineHeight: 19, fontFamily: fonts.regular, color: t.danger },
  overlay: { flex: 1, backgroundColor: t.overlay, alignItems: 'center', justifyContent: 'center' },
  overlayCard: { backgroundColor: t.surface, borderRadius: radius.xxl, padding: spacing.xxl, alignItems: 'center', gap: spacing.md },
  overlayText: { fontSize: font.body, fontFamily: fonts.medium, color: t.text },
}));
