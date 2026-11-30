# Campus Store — loaders

Brand loaders for the React Native app, in green `#0B3D2E` and lime `#9BD41F`. Plain JavaScript; the only library needed is **react-native-svg**.

| Component | What it looks like | Use it for |
|---|---|---|
| `FullScreenLoader` | Green screen, Link up animation, wordmark, sliding lime bar | App start (checking login, first data load) |
| `LinkUpLoader` | The two Cs slide apart and lock together | Any big wait; `onDark={false}` for light backgrounds |
| `ChasingCs` | Green + lime arcs spinning round a ring | Loading more, small inline waits |
| `DrawOnLoader` | Logo draws itself, then wipes | Posting a listing, uploading photos |
| `LoadingButton` | Button that shows bouncing dots or a spinner | Log in, Register, Post, Send, Mark sold |
| `LoadingDots` | Three bouncing dots | Inside your own buttons |
| `ProductGridSkeleton` | Grey shimmering cards shaped like ProductCard | Home feed, Wishlist, Search results first load |
| `ChatRowSkeleton` | Shimmering chat row | Chats list first load |
| `SkeletonBox` | One shimmering block | Build any other loading layout |

All of them slow down (instead of stopping) when the phone's **Reduce motion** setting is on, and screen readers announce them as "Loading".

## 1. Install

```bash
# Expo
npx expo install react-native-svg

# React Native CLI
npm install react-native-svg
cd ios && pod install && cd ..
```

## 2. Copy the files

Copy these folders into your app's `mobile/src/`:

```
src/components/loaders/   ← the loaders (required)
src/screens/LoaderDemoScreen.js   ← optional test screen
```

The loaders use the **Space Grotesk** font names (`SpaceGrotesk-Bold`, `SpaceGrotesk-Medium`) from the brand kit. Load the fonts as described in the brand kit README; until you do, the text falls back to the system font, but the animations work the same.

## 3. Use them

Import from one place:

```js
import { FullScreenLoader, LoadingButton, ProductGridSkeleton, ChasingCs } from '../components/loaders';
```

### App start — `App.js`

```js
const [ready, setReady] = useState(false);

useEffect(() => {
  checkLoginAndLoad().finally(() => setReady(true));
}, []);

if (!ready) return <FullScreenLoader />;
return <NavigationContainer>…</NavigationContainer>;
```

### Login button — `LoginScreen.js`

```js
const [loading, setLoading] = useState(false);

const onLogin = async () => {
  setLoading(true);
  try {
    await api.post('/auth/login', { email, password });
  } finally {
    setLoading(false);
  }
};

<LoadingButton title="Log in" loading={loading} onPress={onLogin} />
<LoadingButton title="Create account" variant="secondary" onPress={goToRegister} />
```

### Home feed — `HomeScreen.js`

```js
{firstLoad ? (
  <ProductGridSkeleton count={4} />
) : (
  <FlatList
    data={listings}
    numColumns={2}
    renderItem={({ item }) => <ProductCard item={item} />}
    onEndReached={loadMore}
    ListFooterComponent={loadingMore ? <ChasingCs size={28} style={{ alignSelf: 'center', marginVertical: 16 }} /> : null}
    refreshControl={
      <RefreshControl
        refreshing={refreshing}
        onRefresh={refresh}
        colors={['#0B3D2E', '#9BD41F']} // Android
        tintColor="#0B3D2E" // iOS
      />
    }
  />
)}
```

(The pull-to-refresh spinner itself is drawn by the phone, so it can only be recoloured, not replaced. The colours above match the brand.)

### Post a listing — `PostListingScreen.js`

```js
<LoadingButton
  title="Post listing"
  loader="spinner"
  loadingText="Posting…"
  loading={posting}
  onPress={submit}
/>

{/* Optional: cover the screen while photos upload */}
<Modal visible={uploading} transparent animationType="fade">
  <View style={{ flex: 1, backgroundColor: 'rgba(247,245,238,0.94)', alignItems: 'center', justifyContent: 'center' }}>
    <DrawOnLoader />
    <Text style={{ marginTop: 20, color: '#4F5F57' }}>Uploading photos…</Text>
  </View>
</Modal>
```

### Chats list — `ChatsScreen.js`

```js
{loading ? [1, 2, 3, 4, 5].map((i) => <ChatRowSkeleton key={i} />) : <FlatList … />}
```

## Props

| Component | Props (default) |
|---|---|
| `FullScreenLoader` | `message` ("Finding deals on your campus…"), `showWordmark` (true) |
| `LinkUpLoader` | `size` (120), `onDark` (true = white + lime; false = green + lime) |
| `ChasingCs` | `size` (40), `color` (green), `accentColor` (lime), `trackColor` (light grey) |
| `DrawOnLoader` | `size` (120), `color`, `accentColor`, `ghostColor` |
| `LoadingButton` | `title`, `onPress`, `loading`, `disabled`, `variant` ('primary' / 'secondary'), `loader` ('dots' / 'spinner'), `loadingText` |
| `LoadingDots` | `color` (lime), `size` (8), `gap` (7) |
| `ProductGridSkeleton` | `count` (4) |
| `SkeletonBox` | `width` ('100%'), `height` (14), `radius` (6) |

All accept `style`.

## Check them on your phone

Add `LoaderDemoScreen` to your navigator for a minute and open it. It shows every loader, and the buttons switch to their loading state when tapped. Remove it afterwards.

## Tip for Claude Code

> "Use the components in `src/components/loaders` everywhere the app waits: `FullScreenLoader` on app start, `LoadingButton` for every submit button, `ProductGridSkeleton` on first load of Home, Wishlist and Search, and `ChatRowSkeleton` on Chats. Remove any `ActivityIndicator`."
