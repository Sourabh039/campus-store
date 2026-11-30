// ROOT LAYOUT: wraps every screen in the app.
// It is a "Stack": new screens slide in on top, and the back button returns.
//
//   (auth)            -> Login, Register, OTP      (no header)
//   (tabs)            -> Home, Sell, Chats, Profile (bottom tab bar)
//   product/[id]      -> Product detail            (opens on top of the tabs)
//   product/[id]/edit -> Edit listing
//   chat/[id]         -> Chat room
//   notifications     -> Notifications (from Profile)
//   edit-profile      -> Edit profile (from Profile)
//   user/[id]         -> Someone's public profile
//
// It also:
//   - keeps the green splash screen up until the Space Grotesk font has loaded,
//   - wraps everything in <AuthProvider> and <WishlistProvider>,
//     so every screen can call useAuth() and useWishlist().
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider } from '../context/AuthContext';
import { WishlistProvider } from '../context/WishlistContext';
import { ChatProvider } from '../context/ChatContext';
import { fontFiles, fonts, useAppTheme } from '../theme';

// Don't hide the splash screen by itself; we hide it when the font is ready.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const t = useAppTheme();
  const [fontsLoaded, fontError] = useFonts(fontFiles);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Still loading the font: keep showing the splash screen.
  // (If the font fails to load, the app still opens with the phone's normal font.)
  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <AuthProvider>
      {/* Inside AuthProvider, because the wishlist belongs to the logged-in user */}
      <WishlistProvider>
      {/* The live chat connection (Socket.IO), also only while logged in */}
      <ChatProvider>
      <Stack
        screenOptions={{
          headerTintColor: t.text,
          headerStyle: { backgroundColor: t.surface },
          headerTitleStyle: { fontFamily: fonts.bold },
          contentStyle: { backgroundColor: t.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Product detail draws its own back button on top of the photo */}
        <Stack.Screen name="product/[id]/index" options={{ headerShown: false }} />
        {/* Edit listing has its own header with an X */}
        <Stack.Screen name="product/[id]/edit" options={{ headerShown: false }} />
        {/* Chat room draws its own header (person + item) */}
        <Stack.Screen name="chat/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="notifications" options={{ headerShown: false }} />
        <Stack.Screen name="edit-profile" options={{ headerShown: false }} />
        <Stack.Screen name="user/[id]" options={{ headerShown: false }} />
      </Stack>
      {/* Dark icons on the light theme, light icons on the dark theme */}
      <StatusBar style={t.statusBar} />
      </ChatProvider>
      </WishlistProvider>
    </AuthProvider>
  );
}
