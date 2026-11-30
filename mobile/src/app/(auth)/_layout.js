// AUTH GROUP LAYOUT: the screens a user sees BEFORE logging in.
// The folder name "(auth)" is in brackets, so it does NOT appear in the URL:
// the login screen's route is "/login", not "/auth/login".
import { Stack } from 'expo-router';
import { useAppTheme } from '../../theme';

export default function AuthLayout() {
  const t = useAppTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.background } }} />;
}
