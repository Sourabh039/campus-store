// TABS LAYOUT: the bottom tab bar shown after logging in.
// Each <Tabs.Screen name="..."> matches a file in this folder:
//   home.js, wishlist.js, post.js, chats.js, profile.js
// The folder name "(tabs)" is in brackets, so routes are "/home", "/post", ...
//
// GUARD: these screens are only for logged-in users. If there is no user
// (never logged in, or just logged out), we send them to Login.
import { View } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useOpenFromNotification } from '../../services/push';
import { fonts, makeStyles, sizes, useAppTheme } from '../../theme';

// Small helper so each tab only has to name its icon.
function tabIcon(name) {
  return ({ color }) => <Feather name={name} size={22} color={color} />;
}

export default function TabsLayout() {
  const { user } = useAuth();
  const { unreadTotal, unreadNotifications } = useChat();
  const t = useAppTheme();
  const styles = useStyles();
  // FR-6.5 Tapping a phone push opens its chat / Notifications (only once logged in).
  useOpenFromNotification();

  if (!user) {
    return <Redirect href="/login" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.tabActive,
        tabBarInactiveTintColor: t.tabInactive,
        tabBarStyle: styles.bar,
        tabBarLabelStyle: styles.label,
        sceneStyle: { backgroundColor: t.background },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="wishlist" options={{ title: 'Wishlist', tabBarIcon: tabIcon('heart') }} />
      <Tabs.Screen
        name="post"
        options={{
          title: 'Sell',
          // The Sell tab is a raised lime "+" button (brand: lime = highlight / FAB).
          tabBarIcon: () => (
            <View style={styles.sellButton}>
              <Feather name="plus" size={26} color={t.sellIcon} />
            </View>
          ),
          tabBarAccessibilityLabel: 'Sell an item',
        }}
      />
      <Tabs.Screen
        name="chats"
        options={{
          title: 'Chats',
          tabBarIcon: tabIcon('message-square'),
          // Lime bubble with the number of unread messages (hidden when 0)
          tabBarBadge: unreadTotal > 0 ? (unreadTotal > 99 ? '99+' : unreadTotal) : undefined,
          tabBarBadgeStyle: styles.badge,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: tabIcon('user'),
          // Unread notifications (FR-9.1)
          tabBarBadge: unreadNotifications > 0 ? (unreadNotifications > 99 ? '99+' : unreadNotifications) : undefined,
          tabBarBadgeStyle: styles.badge,
        }}
      />
    </Tabs>
  );
}

const useStyles = makeStyles((t) => ({
  bar: {
    height: sizes.tabBar,
    paddingTop: 6,
    backgroundColor: t.surface,
    borderTopColor: t.border,
  },
  label: { fontFamily: fonts.medium, fontSize: 11 },
  badge: { backgroundColor: t.accent, color: t.onAccent, fontFamily: fonts.bold, fontSize: 11 },
  sellButton: {
    width: 52,
    height: 52,
    marginTop: -22, // sticks up out of the tab bar
    borderRadius: 26,
    backgroundColor: t.sellButton,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: t.surface,
  },
}));
