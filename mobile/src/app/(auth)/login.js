// LOGIN SCREEN  ->  route "/login"
// FR-1.3 log in with email + password. Layout from docs/ui-design/Login.dc.html,
// colours / logo / font from the brand kit (campus-store-brand).
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import TextField from '../../components/TextField';
import Button from '../../components/Button';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../services/api';
import { fonts, font, logos, makeStyles, radius, spacing, useAppTheme } from '../../theme';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const t = useAppTheme();
  const styles = useStyles();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setError('');

    // Quick checks on the phone first (the server checks again).
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password);
      // replace = the user can't press "back" to return to Login.
      router.replace('/home');
    } catch (err) {
      // Not verified yet? Send a fresh code, then open the OTP screen with their email.
      if (err.response && err.response.data && err.response.data.needsVerification) {
        const cleanEmail = email.trim().toLowerCase();
        try {
          await api.post('/auth/send-otp', { email: cleanEmail });
          router.push({ pathname: '/otp', params: { email: cleanEmail } });
        } catch (sendErr) {
          setError(getErrorMessage(sendErr));
        }
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Pushes the form up when the keyboard opens, so the button stays visible. */}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* Brand logo (the dark-mode version on dark backgrounds) */}
          <Image
            source={logos.full[t.mode]}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Campus Store"
          />

          {/* Headline */}
          <View style={styles.headline}>
            <Text style={styles.title}>Buy and sell{'\n'}on your campus</Text>
            <Text style={styles.subtitle}>Books, cycles, gadgets and hostel gear from students near you.</Text>
          </View>

          {/* Form card */}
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
              returnKeyType="next"
            />
            <TextField
              label="Password"
              placeholder="Your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="password"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            <Pressable
              style={styles.forgot}
              hitSlop={8}
              // FR-1.5 Take the email along, so it doesn't have to be typed again.
              onPress={() => router.push({ pathname: '/forgot-password', params: { email: email.trim() } })}
              accessibilityRole="button"
            >
              <Text style={styles.link}>Forgot password?</Text>
            </Pressable>

            {!!error && <Text style={styles.error}>{error}</Text>}

            <Button title="Log in" onPress={handleLogin} loading={loading} />
          </View>

          {/* "New to Campus Store?" divider + Create account */}
          <View style={styles.signupBlock}>
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>New to Campus Store?</Text>
              <View style={styles.dividerLine} />
            </View>
            <Button title="Create account" variant="secondary" onPress={() => router.push('/register')} />
          </View>

          <Text style={styles.footer}>We send a 6-digit code to your email to verify your account.</Text>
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
    paddingTop: 32,
    paddingBottom: spacing.xl,
    gap: 28,
  },
  // The logo picture is 1600 x 233, so 240 wide -> 35 high.
  logo: { width: 240, height: 35 },
  headline: { gap: spacing.sm },
  title: { fontSize: 30, lineHeight: 37, fontFamily: fonts.bold, color: t.text, letterSpacing: -0.5 },
  subtitle: { fontSize: font.body, lineHeight: 22, fontFamily: fonts.regular, color: t.textMuted },
  card: {
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.border,
    borderRadius: radius.xxl,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  forgot: { alignSelf: 'flex-end', paddingVertical: 4 },
  link: { fontSize: font.small, fontFamily: fonts.bold, color: t.link },
  error: { fontSize: font.small, lineHeight: 19, fontFamily: fonts.regular, color: t.danger },
  signupBlock: { gap: spacing.md },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dividerLine: { flex: 1, height: 1, backgroundColor: t.border },
  dividerText: { fontSize: font.small, fontFamily: fonts.regular, color: t.textMuted },
  footer: {
    marginTop: 'auto',
    fontSize: 12,
    lineHeight: 18,
    fontFamily: fonts.regular,
    color: t.textMuted,
    textAlign: 'center',
  },
}));
