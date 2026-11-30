// REGISTER SCREEN  ->  route "/register"
// FR-1.1 create an account. No mockup, so it reuses the Login look.
// On success the server sends an OTP, and we open the OTP screen with the email.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import TextField from '../../components/TextField';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import BackButton from '../../components/BackButton';
import api, { getErrorMessage } from '../../services/api';
import { fonts, font, makeStyles, radius, spacing } from '../../theme';

const YEARS = [1, 2, 3, 4];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterScreen() {
  const router = useRouter();
  const styles = useStyles();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Same rules as the backend, so the user gets the message without waiting.
  // Returns an error sentence, or '' if everything is fine.
  function checkForm() {
    if (!name.trim() || !email.trim() || !phone.trim() || !password || !department.trim() || !year) {
      return 'Please fill in every field and choose your year.';
    }
    if (!EMAIL_PATTERN.test(email.trim())) return 'Please enter a valid email address.';
    if (!/^[0-9]{10}$/.test(phone.trim())) return 'Phone number must be 10 digits.';
    if (password.length < 6) return 'Password must be at least 6 characters.';
    return '';
  }

  async function handleRegister() {
    const problem = checkForm();
    setError(problem);
    if (problem) return;

    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      await api.post('/auth/register', {
        name: name.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        password,
        department: department.trim(),
        year,
      });
      // Account made + code sent. Open the OTP screen and tell it the email.
      router.push({ pathname: '/otp', params: { email: cleanEmail } });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <BackButton />

          <View style={styles.headline}>
            <Text style={styles.title}>Create your account</Text>
            <Text style={styles.subtitle}>Only your name and department are shown to other students.</Text>
          </View>

          <View style={styles.card}>
            <TextField label="Full name" placeholder="e.g. Priya Sharma" value={name} onChangeText={setName} autoComplete="name" maxLength={100} />
            <TextField
              label="College email"
              placeholder="name@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              maxLength={150}
            />
            <TextField
              label="Phone"
              placeholder="10-digit mobile number"
              value={phone}
              onChangeText={setPhone}
              keyboardType="number-pad"
              autoComplete="tel"
              maxLength={10}
            />
            <TextField
              label="Password"
              placeholder="At least 6 characters"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
            />
            <TextField
              label="Department"
              placeholder="e.g. Computer Science"
              value={department}
              onChangeText={setDepartment}
              maxLength={100}
            />

            {/* Year: one chip per year, the chosen one is filled */}
            <View style={styles.yearBlock}>
              <Text style={styles.label}>Year</Text>
              <View style={styles.chipRow}>
                {YEARS.map((y) => (
                  <Chip key={y} label={String(y)} selected={year === y} onPress={() => setYear(y)} />
                ))}
              </View>
            </View>

            {!!error && <Text style={styles.error}>{error}</Text>}

            <Button title="Create account" onPress={handleRegister} loading={loading} />
          </View>

          <View style={styles.loginRow}>
            <Text style={styles.muted}>Already have an account?</Text>
            <Button title="Log in" variant="secondary" onPress={() => router.back()} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.background },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.xxl,
  },
  headline: { gap: spacing.sm },
  title: { fontSize: font.title, fontFamily: fonts.bold, color: t.text, letterSpacing: -0.5 },
  subtitle: { fontSize: font.body, lineHeight: 22, fontFamily: fonts.regular, color: t.textMuted },
  card: {
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.border,
    borderRadius: radius.xxl,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  yearBlock: { gap: 6 },
  label: { fontSize: font.small, fontFamily: fonts.medium, color: t.text },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  error: { fontSize: font.small, lineHeight: 19, fontFamily: fonts.regular, color: t.danger },
  loginRow: { gap: spacing.md },
  muted: { fontSize: font.small, fontFamily: fonts.regular, color: t.textMuted, textAlign: 'center' },
}));
