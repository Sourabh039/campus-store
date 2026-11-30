// OTP SCREEN  ->  route "/otp?email=..."
// FR-1.2 enter the 6-digit code that was emailed (for now: printed in the backend terminal).
// Opened from Register (new account) or from Login (account not verified yet).
// A correct code logs the user in and opens Home straight away.
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Button from '../../components/Button';
import BackButton from '../../components/BackButton';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { fonts, font, makeStyles, radius, spacing, useAppTheme } from '../../theme';

const RESEND_WAIT_SECONDS = 30;

export default function OtpScreen() {
  const router = useRouter();
  const t = useAppTheme();
  const styles = useStyles();
  const { email } = useLocalSearchParams(); // passed in by Register or Login
  const { verifyOtp } = useAuth();

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_WAIT_SECONDS);

  // Count down once per second until "Resend code" can be pressed again.
  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer); // stop the timer if the screen closes
  }, [secondsLeft]);

  async function handleVerify() {
    setError('');
    setInfo('');
    if (!/^[0-9]{6}$/.test(code)) {
      setError('Please enter the 6-digit code.');
      return;
    }

    setVerifying(true);
    try {
      await verifyOtp(email, code); // saves the token + user in AuthContext
      // replace = the user can't press "back" into the sign-up screens.
      router.replace('/home');
    } catch (err) {
      setError(getErrorMessage(err));
      setVerifying(false);
    }
  }

  async function handleResend() {
    setError('');
    setInfo('');
    setResending(true);
    try {
      await api.post('/auth/send-otp', { email });
      setCode('');
      setInfo('A new code was sent. Only the newest code works.');
      setSecondsLeft(RESEND_WAIT_SECONDS);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  }

  // Opened without an email (should not happen) -> nothing to verify.
  if (!email) {
    return (
      <SafeAreaView style={[styles.safe, styles.content]}>
        <BackButton />
        <Text style={styles.error}>No email given. Please register or log in again.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <BackButton />

          <View style={styles.headline}>
            <Text style={styles.title}>Verify your email</Text>
            <Text style={styles.subtitle}>
              We sent a 6-digit code to <Text style={styles.email}>{email}</Text>. It is valid for 10 minutes.
            </Text>
          </View>

          <View style={styles.card}>
            <TextInput
              value={code}
              // Keep only digits, even if something else is pasted.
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
              returnKeyType="done"
              onSubmitEditing={handleVerify}
            />

            {!!error && <Text style={styles.error}>{error}</Text>}
            {!!info && <Text style={styles.info}>{info}</Text>}

            <Button title="Verify" onPress={handleVerify} loading={verifying} />
            <Button
              title={secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : 'Resend code'}
              variant="secondary"
              onPress={handleResend}
              loading={resending}
              disabled={secondsLeft > 0}
            />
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
