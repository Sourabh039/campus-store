// FORGOT PASSWORD  ->  route "/forgot-password"  (from Login > "Forgot password?")
// FR-1.5 two steps on one screen:
//   Step 1 "email": type your email -> POST /api/auth/forgot-password sends a 6-digit code
//                   (for now: printed in the backend terminal, like the sign-up code).
//   Step 2 "reset": type the code + a new password -> POST /api/auth/reset-password.
//                   Success logs you in and opens Home.
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Button from '../../components/Button';
import BackButton from '../../components/BackButton';
import TextField from '../../components/TextField';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { fonts, font, makeStyles, radius, spacing, useAppTheme } from '../../theme';

const RESEND_WAIT_SECONDS = 30;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const t = useAppTheme();
  const styles = useStyles();
  const { resetPassword } = useAuth();
  const params = useLocalSearchParams(); // Login passes the email it already has

  const [step, setStep] = useState('email'); // 'email' -> 'reset'
  const [email, setEmail] = useState(params.email ? String(params.email) : '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  // "Resend code in 30s" countdown.
  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  // Step 1 (and "Resend code"): ask the server to send a code.
  async function sendCode() {
    setError('');
    setInfo('');
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/auth/forgot-password', { email: cleanEmail });
      setEmail(cleanEmail);
      setCode('');
      setStep('reset');
      setSecondsLeft(RESEND_WAIT_SECONDS);
      setInfo(step === 'reset' ? 'A new code was sent. Only the newest code works.' : '');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  // Step 2: code + new password.
  async function handleReset() {
    setError('');
    setInfo('');
    if (!/^[0-9]{6}$/.test(code)) return setError('Please enter the 6-digit code.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirm) return setError("The two passwords don't match.");

    setBusy(true);
    try {
      await resetPassword(email, code, password); // saves the token + user
      router.replace('/home'); // replace = "back" can't return to these screens
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
    return undefined;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <BackButton />

          {step === 'email' ? (
            <>
              <View style={styles.headline}>
                <Text style={styles.title}>Forgot password?</Text>
                <Text style={styles.subtitle}>Enter your account email. We'll send you a 6-digit code to set a new password.</Text>
              </View>
              <View style={styles.card}>
                <TextField
                  label="Email"
                  placeholder="name@example.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  autoCorrect={false}
                  autoFocus={!email}
                  returnKeyType="send"
                  onSubmitEditing={sendCode}
                />
                {!!error && <Text style={styles.error}>{error}</Text>}
                <Button title="Send code" onPress={sendCode} loading={busy} />
              </View>
            </>
          ) : (
            <>
              <View style={styles.headline}>
                <Text style={styles.title}>Set a new password</Text>
                <Text style={styles.subtitle}>
                  If <Text style={styles.email}>{email}</Text> has an account, we sent it a 6-digit code. It is valid for 10 minutes.
                </Text>
              </View>
              <View style={styles.card}>
                <TextInput
                  value={code}
                  onChangeText={(text) => setCode(text.replace(/[^0-9]/g, ''))}
                  placeholder="------"
                  placeholderTextColor={t.inputBorder}
                  selectionColor={t.primary}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  autoComplete="one-time-code"
                  maxLength={6}
                  autoFocus
                  accessibilityLabel="6-digit code"
                  style={styles.codeInput}
                />
                <TextField
                  label="New password"
                  placeholder="At least 6 characters"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoComplete="new-password"
                />
                <TextField
                  label="Confirm new password"
                  placeholder="Type it again"
                  value={confirm}
                  onChangeText={setConfirm}
                  secureTextEntry
                  autoComplete="new-password"
                  returnKeyType="done"
                  onSubmitEditing={handleReset}
                />

                {!!error && <Text style={styles.error}>{error}</Text>}
                {!!info && <Text style={styles.info}>{info}</Text>}

                <Button title="Save new password" onPress={handleReset} loading={busy} loadingText="Saving…" />
                <Button
                  title={secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : 'Resend code'}
                  variant="secondary"
                  onPress={sendCode}
                  disabled={secondsLeft > 0 || busy}
                />
                <Button
                  title="Use a different email"
                  variant="secondary"
                  onPress={() => {
                    setStep('email');
                    setError('');
                    setInfo('');
                  }}
                  disabled={busy}
                />
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Same look as the OTP screen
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
  email: { fontFamily: fonts.bold, color: t.text },
  card: {
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.border,
    borderRadius: radius.xxl,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  codeInput: {
    height: 60,
    borderWidth: 1.5,
    borderColor: t.inputBorder,
    borderRadius: radius.md,
    textAlign: 'center',
    fontSize: 28,
    fontFamily: fonts.bold,
    letterSpacing: 10,
    color: t.text,
    backgroundColor: t.surfaceAlt,
  },
  error: { fontSize: font.small, lineHeight: 19, fontFamily: fonts.regular, color: t.danger },
  info: { fontSize: font.small, lineHeight: 19, fontFamily: fonts.regular, color: t.success },
}));
