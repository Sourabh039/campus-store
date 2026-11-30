// Campus Store theme: colours, font, sizes.
// Colours come from docs/ui-design/colors.js (the brand kit, campus-store-brand/theme/colors.js,
// plus a few extra tokens used by the mockups): forest green #0B3D2E + lime #9BD41F,
// with a light AND a dark version.
//
// How a screen uses it:
//   const useStyles = makeStyles((t) => ({ box: { backgroundColor: t.surface } }));
//   ...inside the component:
//   const t = useAppTheme();     // colours for icons etc.  (t.primary, t.text, ...)
//   const styles = useStyles();  // styles in the right colours for light/dark mode
//
// Brand rules:
//   - Lime (accent) is a FILL colour: badges, highlights. Never lime text on white (use accentText).
//   - Text on lime is always dark green (onAccent).
import { StyleSheet, useColorScheme } from 'react-native';

// Raw brand colours (screens use the theme tokens below, not these directly)
export const palette = {
  green900: '#06261C',
  green800: '#0B3D2E', // logo green
  green700: '#145C45',
  green100: '#E3EFE8',
  lime500: '#9BD41F', // logo lime
  lime300: '#B6E356',
  lime700: '#3F6B00',
  cream: '#F7F5EE',
  white: '#FFFFFF',
  ink: '#10241C',
};

export const lightTheme = {
  mode: 'light',

  // Screens and cards
  background: '#F7F5EE', // app background (warm off-white)
  surface: '#FFFFFF', // cards, sheets, inputs
  surfaceAlt: '#EEF2EA', // segmented controls, "Sold" banner
  border: '#E4E0D5', // card borders, dividers
  inputBorder: '#CFCABD',

  // Text
  text: '#10241C',
  textMuted: '#4F5F57', // secondary text, timestamps
  placeholder: '#5E6D65',
  link: '#0B3D2E',

  // Brand
  primary: '#0B3D2E', // main buttons, active tab, selected chip, avatars
  onPrimary: '#FFFFFF', // text/icons on primary
  primaryPressed: '#06261C',
  primary700: '#145C45', // safety-tip text
  accent: '#9BD41F', // Sell button, Negotiable pill, badges - a fill colour, never text on white
  accentTint: '#EEF6D9', // selected option, safety tip, photo placeholders
  onAccent: '#0B3D2E', // text/icons on accent
  accentText: '#3F6B00', // "lime" as text on a light background

  // Status
  success: '#1E7A4C',
  warning: '#9A5B00',
  warningBg: '#FEF3C7', // "Reserved" banner
  warningText: '#92400E',
  danger: '#C0392B',
  dangerBg: '#FBE4E1', // "Hidden" banner
  onDanger: '#FFFFFF',

  // App-specific
  price: '#0B3D2E',
  soldBadge: '#4F5F57',
  chatMine: '#0B3D2E',
  chatMineText: '#FFFFFF',
  chatTheirs: '#FFFFFF', // with a border
  chatTheirsText: '#10241C',
  sellButton: '#9BD41F',
  sellIcon: '#0B3D2E',
  tabActive: '#0B3D2E',
  tabInactive: '#4F5F57',
  overlay: 'rgba(16, 36, 28, 0.45)', // dark see-through layer behind pop-up sheets
  statusBar: 'dark',
};

export const darkTheme = {
  mode: 'dark',

  background: '#08140F',
  surface: '#10211A',
  surfaceAlt: '#172E24',
  border: '#26392F',
  inputBorder: '#33483D',

  text: '#EEF3EC',
  textMuted: '#A3B3A9',
  placeholder: '#8FA096',
  link: '#B6E356',

  // In dark mode, lime becomes the main button colour
  primary: '#9BD41F',
  onPrimary: '#08140F',
  primaryPressed: '#B6E356',
  primary700: '#B6E356',
  accent: '#9BD41F',
  accentTint: '#1F3A12',
  onAccent: '#08140F',
  accentText: '#B6E356',

  success: '#6BD69A',
  warning: '#F2B84B',
  warningBg: '#3A2A08',
  warningText: '#F2B84B',
  danger: '#FF7A6E',
  dangerBg: '#3A1A17',
  onDanger: '#08140F',

  price: '#B6E356',
  soldBadge: '#A3B3A9',
  chatMine: '#9BD41F',
  chatMineText: '#08140F',
  chatTheirs: '#172E24',
  chatTheirsText: '#EEF3EC',
  sellButton: '#9BD41F',
  sellIcon: '#08140F',
  tabActive: '#9BD41F',
  tabInactive: '#A3B3A9',
  overlay: 'rgba(0, 0, 0, 0.6)',
  statusBar: 'light',
};

// Font names match the .ttf files in assets/fonts (Space Grotesk, the logo's font).
// With a custom font, use these instead of fontWeight.
export const fonts = {
  bold: 'SpaceGrotesk-Bold', // headings, buttons, prices
  medium: 'SpaceGrotesk-Medium', // labels, tabs, chips
  regular: 'SpaceGrotesk-Regular', // body text
};

// The font files, loaded once when the app starts (src/app/_layout.js).
export const fontFiles = {
  [fonts.bold]: require('../assets/fonts/SpaceGrotesk-Bold.ttf'),
  [fonts.medium]: require('../assets/fonts/SpaceGrotesk-Medium.ttf'),
  [fonts.regular]: require('../assets/fonts/SpaceGrotesk-Regular.ttf'),
};

// Brand logo pictures, for light and dark backgrounds.
export const logos = {
  full: { light: require('../assets/logo/campus-store-logo.png'), dark: require('../assets/logo/campus-store-logo-on-dark.png') },
  mark: { light: require('../assets/logo/campus-store-mark.png'), dark: require('../assets/logo/campus-store-mark-on-dark.png') },
};

export const radius = { sm: 8, md: 12, lg: 14, xl: 16, xxl: 18, pill: 999 };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

export const font = {
  title: 26,
  heading: 18,
  body: 15,
  small: 13,
  tiny: 11,
};

export const sizes = {
  button: 52, // primary button height
  input: 48, // text input height
  touch: 44, // minimum touch target
  tabBar: 78,
};

// Picks the light or dark theme from the phone's setting.
export function useAppTheme() {
  const scheme = useColorScheme();
  return scheme === 'dark' ? darkTheme : lightTheme;
}

// Builds a "useStyles" hook from a function of the theme.
// The styles are made once per mode (light/dark) and then reused.
export function makeStyles(createStyles) {
  const madeStyles = {};
  return function useStyles() {
    const t = useAppTheme();
    if (!madeStyles[t.mode]) {
      madeStyles[t.mode] = StyleSheet.create(createStyles(t));
    }
    return madeStyles[t.mode];
  };
}
