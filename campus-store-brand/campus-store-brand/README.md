# Campus Store — brand kit

Logo: **Linked Cs** — two letter Cs facing each other, like two students trading.

| Colour | Hex |
|---|---|
| Brand green | `#0B3D2E` |
| Brand lime | `#9BD41F` |

Font: **Space Grotesk** (Bold for headings, buttons and prices; Medium for labels; Regular for body text). Free under the SIL Open Font License (`fonts/OFL.txt`).

## What's in here

| Folder | Files | Use it for |
|---|---|---|
| `logo/` | `campus-store-logo` (.svg/.png) | Logo on light backgrounds: login screen, report cover |
| | `campus-store-logo-on-dark` | Logo on green or dark backgrounds |
| | `campus-store-mark` / `-on-dark` | The symbol alone: header, avatar, small spaces |
| `app-icon/` | `icon-1024.png` | Main app icon (iOS + Expo). Square on purpose: the phone rounds the corners |
| | `icon-rounded-preview.png` | How the icon looks on a phone, for slides and your report |
| | `android/adaptive-*.png` | Android adaptive icon layers (Expo) |
| | `react-native-cli/` | Ready-made Android `res` folders and iOS icon (non-Expo projects) |
| `splash/` | `splash-icon.png` | Splash logo on transparent, used with green background `#0B3D2E` |
| | `splash-full-1284x2778.png` | Full splash screen image |
| `theme/` | `colors.js` | All app colours (light + dark mode) and font names |
| | `palette-preview.png` | Picture of the palette and a sample listing card |
| `fonts/` | `SpaceGrotesk-*.ttf` | Font files to add to the app |

## Rules that keep it looking right

- Lime `#9BD41F` is a **fill colour** (badges, highlights, dark-mode buttons). Never put lime text on white; it's unreadable. Use `accentText` instead.
- Text on lime is always dark green, never white.
- Main buttons: green with white text in light mode, lime with dark text in dark mode. `colors.js` already does this.
- Leave space around the logo at least as wide as one C stroke. Don't stretch, rotate or recolour it.

## Adding it to the app

### If you use Expo

1. Copy `app-icon/`, `splash/` into `assets/`, `fonts/` into `assets/fonts/`, and `theme/colors.js` into `src/theme/`.
2. In `app.json`:

```json
{
  "expo": {
    "name": "Campus Store",
    "icon": "./assets/app-icon/icon-1024.png",
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/app-icon/android/adaptive-foreground.png",
        "monochromeImage": "./assets/app-icon/android/adaptive-monochrome.png",
        "backgroundColor": "#0B3D2E"
      }
    },
    "plugins": [
      ["expo-splash-screen", {
        "image": "./assets/splash/splash-icon.png",
        "imageWidth": 200,
        "backgroundColor": "#0B3D2E"
      }],
      ["expo-font", {
        "fonts": [
          "./assets/fonts/SpaceGrotesk-Bold.ttf",
          "./assets/fonts/SpaceGrotesk-Medium.ttf",
          "./assets/fonts/SpaceGrotesk-Regular.ttf"
        ]
      }]
    ]
  }
}
```

3. Rebuild the app (`npx expo prebuild --clean`, then run it) so the new icon and splash show up.

### If you use React Native CLI (no Expo)

1. **Android icon:** copy everything inside `app-icon/react-native-cli/android/res/` into `android/app/src/main/res/`, replacing the old `ic_launcher` files.
2. **iOS icon:** open `ios/<YourApp>/Images.xcassets/AppIcon.appiconset` in Xcode and drop in `AppIcon-1024.png` as the single-size icon.
3. **Fonts:** put the `.ttf` files in `assets/fonts/`, add `module.exports = { assets: ['./assets/fonts'] };` to `react-native.config.js`, then run `npx react-native-asset`.
4. **Splash:** easiest with the `react-native-bootsplash` package, using `splash/splash-icon.png` and background `#0B3D2E`.

### Using the colours in a screen

```js
import { useAppTheme, fonts } from '../theme/colors';

export default function HomeScreen() {
  const t = useAppTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.background }}>
      <Text style={{ color: t.text, fontFamily: fonts.bold, fontSize: 24 }}>
        Fresh on campus
      </Text>
    </View>
  );
}
```

Tip for Claude Code: ask it to "replace every hard-coded colour in the app with tokens from `src/theme/colors.js`".
