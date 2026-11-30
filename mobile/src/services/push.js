// Phone push notifications (FR-6.5): "Riya: Is the cycle still available?" while the app is closed.
//
// How it works:
//   1. After login, the phone asks permission and gets an "Expo push token" (its address).
//   2. We send the token to the backend (PUT /api/users/me/push-token).
//   3. When a message / notification arrives and you're NOT in the app, the backend asks
//      Expo to deliver a push to that token. Tapping it opens the chat (data.url).
//   4. On logout the token is removed, so this phone stops getting that account's pushes.
//
// IMPORTANT: push does NOT work in Expo Go on Android (since SDK 53). It needs a
// "development build" of the app (see README). In Expo Go everything here quietly does nothing.
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useRouter } from 'expo-router';
import api from './api';

// Running inside the Expo Go app?
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// Load expo-notifications only outside Expo Go, so Expo Go never shows push warnings.
const Notifications = isExpoGo ? null : require('expo-notifications');

if (Notifications) {
  // A push that arrives while the app is OPEN: don't pop a banner (the screen already
  // shows it live); just keep it in the notification list.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

// Ask permission, get the token, save it on the server. Returns the token, or null.
export async function registerForPushNotifications() {
  if (!Notifications) return null; // Expo Go: not supported
  try {
    // Android: the "channel" (sound, importance) must exist BEFORE asking permission (Android 13+).
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Messages and updates',
        importance: Notifications.AndroidImportance.MAX,
        lightColor: '#9BD41F',
      });
    }

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      ({ status } = await Notifications.requestPermissionsAsync());
    }
    if (status !== 'granted') return null; // the user said no: the app still works without push

    // The EAS project id (added to app.json by `eas init`) tells Expo which app this is.
    const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    if (!projectId) {
      console.warn('Push notifications: no EAS projectId yet. Run `npx eas-cli@latest init` in mobile/.');
      return null;
    }

    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await api.put('/users/me/push-token', { token });
    return token;
  } catch (err) {
    // Never stop the app because of push (e.g. Firebase not set up yet, no internet).
    console.warn('Push notifications not available:', err.message);
    return null;
  }
}

// Logout: stop sending this account's pushes to this phone. Needs the login token, so call it BEFORE deleting it.
export async function unregisterPushNotifications() {
  if (!Notifications) return;
  try {
    await api.delete('/users/me/push-token');
  } catch {
    // Offline: the server forgets the token anyway when another account logs in on this phone.
  }
}

// Tapping a push opens the screen in its data.url ("/chat/42", "/notifications").
// Works when the app was in the background AND when the tap started the app.
// Use it once, in a layout that only shows for logged-in users.
export function useOpenFromNotification() {
  const router = useRouter();
  const handled = useRef(new Set()); // each push is opened only once

  useEffect(() => {
    if (!Notifications) return undefined;

    function open(response) {
      if (!response) return;
      const id = response.notification.request.identifier;
      const url = response.notification.request.content.data && response.notification.request.content.data.url;
      if (!url || handled.current.has(id)) return;
      handled.current.add(id);
      router.push(url);
    }

    // The tap that started the app (if any)...
    Notifications.getLastNotificationResponseAsync().then(open);
    // ...and taps while the app is running in the background.
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [router]);
}
